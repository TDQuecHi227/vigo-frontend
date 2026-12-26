import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClients;
import org.bson.Document;
import org.bson.types.ObjectId;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.HashMap;
import java.util.concurrent.TimeUnit;
import java.util.logging.Level;
import java.util.logging.Logger;

class MongoFixtureTool {
  public static void main(String[] args) {
    Logger.getLogger("org.mongodb.driver").setLevel(Level.OFF);
    try {
      var env = new HashMap<String, String>();
      for (var line : Files.readAllLines(Path.of(args[0]))) {
        int equals = line.indexOf('=');
        if (equals > 0 && !line.stripLeading().startsWith("#")) {
          String value = line.substring(equals + 1).trim();
          if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) value = value.substring(1, value.length() - 1);
          env.put(line.substring(0, equals).trim(), value);
        }
      }
      String uri = env.get("MONGODB_URI"), database = env.get("MONGODB_DATABASE");
      if (uri == null || database == null) throw new IllegalArgumentException("Missing database config");
      var settings = MongoClientSettings.builder().applyConnectionString(new ConnectionString(uri))
        .applyToClusterSettings(s -> s.serverSelectionTimeout(5, TimeUnit.SECONDS))
        .applyToSocketSettings(s -> s.connectTimeout(3, TimeUnit.SECONDS).readTimeout(5, TimeUnit.SECONDS)).build();
      try (var client = MongoClients.create(settings)) {
        var db = client.getDatabase(database); db.runCommand(new Document("ping", 1));
        if (args[1].equals("ping")) { System.out.println("{\"ok\":true}"); return; }
        if (args[1].equals("audit-fixtures")) {
          var registry = Document.parse(Files.readString(Path.of(args[3])));
          var receipts = Path.of(args[3]).resolveSibling("owned-trip-receipts");
          if (Files.exists(receipts)) try (var paths = Files.list(receipts)) {
            paths.filter(p -> p.toString().endsWith(".json")).forEach(p -> {
              try { registry.put(p.getFileName().toString().replace(".json", ""), Document.parse(Files.readString(p))); }
              catch (Exception error) { throw new IllegalStateException("Invalid ownership receipt"); }
            });
          }
          var ids = new java.util.ArrayList<ObjectId>();
          for (var id : registry.keySet()) {
            if (!ObjectId.isValid(id) || id.equals(args[4]) || !registry.get(id, Document.class).getString("name").startsWith("E2E_")) throw new IllegalArgumentException("Foreign audit target");
            ids.add(new ObjectId(id));
          }
          var counts = new Document();
          counts.put("trips", db.getCollection("trips").countDocuments(new Document("_id", new Document("$in", ids))));
          for (String collection : List.of("trip_members", "expenses", "settlements", "notifications", "activity_logs", "trip_photos")) counts.put(collection, db.getCollection(collection).countDocuments(new Document("tripId", new Document("$in", ids))));
          counts.put("places", db.getCollection("places").countDocuments(new Document("qaTripId", new Document("$in", ids))));
          counts.put("reports", db.getCollection("reports").countDocuments(new Document("targetType", "TRIP").append("targetId", new Document("$in", ids))));
          var remainingIds = new java.util.HashSet<String>();
          for (var doc : db.getCollection("trips").find(new Document("_id", new Document("$in", ids))).projection(new Document("_id", 1))) remainingIds.add(doc.getObjectId("_id").toHexString());
          for (String collection : List.of("trip_members", "expenses", "settlements", "notifications", "activity_logs", "trip_photos")) for (var doc : db.getCollection(collection).find(new Document("tripId", new Document("$in", ids))).projection(new Document("tripId", 1))) remainingIds.add(doc.getObjectId("tripId").toHexString());
          System.out.println(new Document("ok", true).append("ownedReceipts", ids.size()).append("remaining", counts).append("remainingTripIds", remainingIds.stream().sorted().toList()).toJson()); return;
        }
        if (args[1].equals("create-users") || args[1].equals("cleanup-users")) {
          String run = args[2];
          if (!run.matches("[a-f0-9-]{36}")) throw new IllegalArgumentException("Invalid isolated user receipt");
          Path receiptFile = Path.of(args[3]).resolveSibling("owned-user-receipts").resolve(run + ".json");
          if (args[1].equals("create-users")) {
            int count = Integer.parseInt(args[5]);
            if (count < 1 || count > 16 || Files.exists(receiptFile)) throw new IllegalArgumentException("Invalid isolated user count");
            var entries = new java.util.ArrayList<Document>();
            var encoder = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder();
            for (int i = 0; i < count; i++) {
              String email = "e2e-" + run + "-" + i + "@vigo.example.test";
              String password = "ViGoTest!" + java.util.UUID.randomUUID();
              var id = new ObjectId();
              entries.add(new Document("id", id.toHexString()).append("email", email).append("password", password));
            }
            Files.createDirectories(receiptFile.getParent());
            Files.writeString(receiptFile, new Document("users", entries).toJson());
            for (var entry : entries) db.getCollection("users").insertOne(new Document("_id", new ObjectId(entry.getString("id")))
              .append("email", entry.getString("email")).append("displayName", "E2E_" + run)
              .append("passwordHash", encoder.encode(entry.getString("password"))).append("authProvider", "LOCAL")
              .append("status", "ACTIVE").append("systemRole", "USER").append("credentialsVersion", 0L)
              .append("emailVerifiedAt", new java.util.Date()).append("createdAt", new java.util.Date()).append("updatedAt", new java.util.Date()));
            System.out.println(new Document("ok", true).append("users", entries).toJson());
          } else {
            var receipt = Document.parse(Files.readString(receiptFile));
            for (var entry : receipt.getList("users", Document.class)) {
              var id = new ObjectId(entry.getString("id"));
              var filter = new Document("_id", id).append("email", entry.getString("email"))
                .append("displayName", "E2E_" + run).append("systemRole", "USER");
              if (!entry.getString("email").startsWith("e2e-" + run + "-")) throw new IllegalArgumentException("Foreign user target");
              if (db.getCollection("users").countDocuments(new Document("_id", id)) != db.getCollection("users").countDocuments(filter)) throw new IllegalArgumentException("User fixture changed ownership");
              if (db.getCollection("trip_members").countDocuments(new Document("userId", id)) != 0) throw new IllegalArgumentException("Remove isolated trips before users");
              db.getCollection("auth_sessions").deleteMany(new Document("userId", id));
              db.getCollection("notifications").deleteMany(new Document("userId", id));
              db.getCollection("activity_logs").deleteMany(new Document("entityType", "USER").append("entityId", id));
              db.getCollection("users").deleteOne(filter);
            }
            Files.delete(receiptFile);
            System.out.println("{\"ok\":true}");
          }
          return;
        }
        String tripId = args[2];
        if (!ObjectId.isValid(tripId) || tripId.equals(args[4])) throw new IllegalArgumentException("Forbidden fixture target");
        var registry = Document.parse(Files.readString(Path.of(args[3])));
        var receiptPath = Path.of(args[3]).resolveSibling("owned-trip-receipts").resolve(tripId + ".json");
        var receipt = Files.exists(receiptPath) ? Document.parse(Files.readString(receiptPath)) : registry.get(tripId, Document.class);
        if (receipt == null || !receipt.getString("name").startsWith("E2E_")) throw new IllegalArgumentException("Not an owned fixture");
        var oid = new ObjectId(tripId); var trip = db.getCollection("trips").find(new Document("_id", oid)).first();
        if (trip != null && !trip.getString("name").startsWith("E2E_")) throw new IllegalArgumentException("Trip no longer has fixture prefix");
        if (args[1].equals("cleanup-orphan-photos")) {
          // Recovery only after an ALBUM-014 fixture trip was already removed.
          // Normal tests delete photos through ViGo API before removing their trips.
          if (trip != null || !"VIGO-ALBUM-014".equals(receipt.getString("caseId"))) throw new IllegalArgumentException("Not an orphan recovery target");
          var photos = db.getCollection("trip_photos").find(new Document("tripId", oid)).into(new java.util.ArrayList<Document>());
          for (var photo : photos) {
            String publicId = photo.getString("cloudinaryPublicId");
            if (!publicId.contains("/" + tripId + "/") || !receipt.getString("ownerId").equals(photo.getObjectId("uploaderUserId").toHexString())) throw new IllegalArgumentException("Foreign asset target");
            String timestamp = Long.toString(java.time.Instant.now().getEpochSecond());
            String signed = "public_id=" + publicId + "&timestamp=" + timestamp + "&type=authenticated";
            String signature = java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-1").digest((signed + env.get("CLOUDINARY_API_SECRET")).getBytes(java.nio.charset.StandardCharsets.UTF_8)));
            var params = new java.util.LinkedHashMap<String, String>();
            params.put("public_id", publicId); params.put("timestamp", timestamp); params.put("type", "authenticated"); params.put("api_key", env.get("CLOUDINARY_API_KEY")); params.put("signature", signature);
            String body = params.entrySet().stream().map(e -> java.net.URLEncoder.encode(e.getKey(), java.nio.charset.StandardCharsets.UTF_8) + "=" + java.net.URLEncoder.encode(e.getValue(), java.nio.charset.StandardCharsets.UTF_8)).collect(java.util.stream.Collectors.joining("&"));
            var request = java.net.http.HttpRequest.newBuilder(java.net.URI.create("https://api.cloudinary.com/v1_1/" + env.get("CLOUDINARY_CLOUD_NAME") + "/image/destroy"))
              .timeout(java.time.Duration.ofSeconds(15)).header("Content-Type", "application/x-www-form-urlencoded").POST(java.net.http.HttpRequest.BodyPublishers.ofString(body)).build();
            var response = java.net.http.HttpClient.newHttpClient().send(request, java.net.http.HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200 || !List.of("ok", "not found").contains(Document.parse(response.body()).getString("result"))) throw new IllegalStateException("Vendor did not confirm fixture asset removal");
            db.getCollection("trip_photos").deleteOne(new Document("_id", photo.getObjectId("_id")).append("tripId", oid));
          }
          System.out.println(new Document("ok", true).append("removedFixturePhotos", photos.size()).toJson()); return;
        }
        if (args[1].equals("expire-invites")) {
          if (trip == null) throw new IllegalArgumentException("Missing fixture trip");
          db.getCollection("trips").updateOne(new Document("_id", oid), new Document("$set", new Document("invitations.$[].expiresAt", new java.util.Date(0))));
          System.out.println("{\"ok\":true}"); return;
        }
        if (args[1].equals("clear-anchor")) {
          if (trip == null) throw new IllegalArgumentException("Missing fixture trip");
          db.getCollection("trips").updateOne(new Document("_id", oid), new Document("$unset", new Document("latitude", "").append("longitude", "")));
          System.out.println("{\"ok\":true}"); return;
        }
        var foodFilter = new Document("qaTripId", oid).append("externalPlaceId", new Document("$regex", "^E2E_" + tripId + "_"));
        if (args[1].equals("seed-food")) {
          if (trip == null || !("E2E " + tripId).equals(trip.getString("destination"))) throw new IllegalArgumentException("Food fixtures need isolated destination key");
          if (db.getCollection("places").countDocuments(foodFilter) != 0) throw new IllegalArgumentException("Already seeded");
          var places = new java.util.ArrayList<Document>();
          for (int i = 0; i < 12; i++) {
            var hours = new Document("periods", List.of(new Document("open", new Document("day", 0).append("time", i == 2 ? "2000" : i == 1 ? "1700" : "1100"))
                .append("close", new Document("day", i == 2 ? 1 : 0).append("time", i == 2 ? "0200" : i == 1 ? "2200" : "1400"))));
            places.add(new Document("_id", new ObjectId()).append("qaTripId", oid).append("externalPlaceId", "E2E_" + tripId + "_" + i)
              .append("provider", "VIGO_CURATED").append("name", "E2E_Q" + i).append("destinationKey", "e2e-" + tripId)
              .append("latitude", 11.9404 + i * 0.001).append("longitude", 108.4583).append("isCuratedLocal", true)
              .append("mealSlots", i == 3 ? List.of("DINNER") : List.of("BREAKFAST", "LUNCH", "SNACK", "DINNER"))
              .append("rating", 4.0).append("priceLevel", 2).append("categories", List.of("restaurant"))
              .append("openingHours", hours).append("qaExpectedMealPrice", i == 0 ? 99999 : i == 1 ? 100000 : 100001).append("updatedAt", new java.util.Date()));
          }
          db.getCollection("places").insertMany(places);
          System.out.println("{\"ok\":true}"); return;
        }
        if (args[1].equals("cleanup")) db.getCollection("places").deleteMany(foodFilter);
        var counts = new Document();
        var reportFilter = new Document("targetType", "TRIP").append("targetId", oid);
        var ownedReports = db.getCollection("reports").find(reportFilter).projection(new Document("_id", 1)).into(new java.util.ArrayList<Document>());
        counts.append("reports", (long) ownedReports.size());
        if (args[1].equals("cleanup")) {
          for (var report : ownedReports) {
            var related = new Document("entityType", "REPORT").append("entityId", report.getObjectId("_id"));
            db.getCollection("notifications").deleteMany(related);
            db.getCollection("activity_logs").deleteMany(related);
          }
          db.getCollection("reports").deleteMany(reportFilter);
        }
        for (String collection : List.of("expenses", "settlements", "notifications", "activity_logs", "trip_photos")) {
          var filter = new Document("tripId", oid); long count = db.getCollection(collection).countDocuments(filter); counts.append(collection, count);
          if (args[1].equals("cleanup") && !collection.equals("trip_photos")) db.getCollection(collection).deleteMany(filter);
        }
        if (args[1].equals("cleanup") && counts.getLong("trip_photos") != 0) throw new IllegalStateException("Photo API cleanup required");
        var result = new Document("ok", true).append("counts", counts);
        if (args[1].equals("inspect")) {
          var ownExpenses = db.getCollection("expenses").find(new Document("tripId", oid))
              .projection(new Document("_id", 1).append("tripId", 1).append("amount", 1).append("shares", 1).append("payerId", 1))
              .into(new java.util.ArrayList<Document>());
          var reportIds = ownedReports.stream().map(r -> r.getObjectId("_id")).toList();
          var reportLogs = db.getCollection("activity_logs").find(new Document("entityType", "REPORT").append("entityId", new Document("$in", reportIds)))
            .into(new java.util.ArrayList<Document>());
          result.append("snapshot", new Document("trip", trip).append("expenses", ownExpenses).append("reportLogs", reportLogs));
        }
        System.out.println(result.toJson());
      }
    } catch (Exception error) {
      System.out.println("{\"ok\":false,\"errorType\":\"" + error.getClass().getSimpleName() + "\"}"); System.exit(1);
    }
  }
}
