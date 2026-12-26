import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClients;
import org.bson.Document;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.concurrent.TimeUnit;
import java.util.logging.Level;
import java.util.logging.Logger;

/** Delete only accounts created through registration with an exact nonce receipt. */
class MailFixtureCleanup {
  public static void main(String[] args) {
    Logger.getLogger("org.mongodb.driver").setLevel(Level.OFF);
    try {
      var env = new HashMap<String,String>();
      for(var line:Files.readAllLines(Path.of(args[0]))) {
        int split=line.indexOf('='); if(split<=0 || line.stripLeading().startsWith("#")) continue;
        String value=line.substring(split+1).trim();
        if((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) value=value.substring(1,value.length()-1);
        env.put(line.substring(0,split).trim(),value);
      }
      var path=Path.of(args[1]); var receipt=Document.parse(Files.readString(path));
      String nonce=receipt.getString("nonce"), email=receipt.getString("email"), name=receipt.getString("displayName");
      if(!nonce.matches("[a-f0-9]{32}") || !name.equals("E2E_MAIL_"+nonce)
        || !email.equals(env.get("MAIL_USERNAME").toLowerCase().replace("@gmail.com", "+vigo-e2e-"+nonce+"@gmail.com"))) throw new IllegalArgumentException("Foreign mail fixture");
      var settings=MongoClientSettings.builder().applyConnectionString(new ConnectionString(env.get("MONGODB_URI")))
        .applyToClusterSettings(s->s.serverSelectionTimeout(5,TimeUnit.SECONDS)).build();
      try(var client=MongoClients.create(settings)) {
        var db=client.getDatabase(env.get("MONGODB_DATABASE"));
        var users=db.getCollection("users");
        var filter=new Document("email",email).append("displayName",name).append("systemRole","USER").append("authProvider","LOCAL");
        var user=users.find(new Document("email",email)).first();
        if(args.length>2 && args[2].equals("inspect")) {
          System.out.println(new Document("ok",true).append("accountExists",user!=null).append("resetRecordExists",user!=null && user.get("passwordReset")!=null).toJson());
          return;
        }
        if(user!=null) {
          if(users.countDocuments(filter)!=1) throw new IllegalStateException("Fixture ownership mismatch");
          var id=user.getObjectId("_id");
          if(db.getCollection("trip_members").countDocuments(new Document("userId",id))!=0) throw new IllegalStateException("Mail fixture joined a trip; cleanup trips first");
          db.getCollection("auth_sessions").deleteMany(new Document("userId",id));
          db.getCollection("notifications").deleteMany(new Document("userId",id));
          db.getCollection("activity_logs").deleteMany(new Document("entityType","USER").append("entityId",id));
          users.deleteOne(filter.append("_id",id));
        }
        Files.delete(path);
        System.out.println("{\"ok\":true}");
      }
    } catch(Exception error) { System.out.println("{\"ok\":false,\"reason\":\"Owned mail fixture cleanup could not be verified\"}");System.exit(1); }
  }
}
