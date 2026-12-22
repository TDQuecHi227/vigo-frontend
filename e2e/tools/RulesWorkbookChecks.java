import com.vigo_be.modules.itinerary.service.FoodSuggestionScorer;
import com.vigo_be.modules.itinerary.service.TripItineraryAccess;
import com.vigo_be.modules.place.model.Place;
import com.vigo_be.modules.place.model.MealSlot;
import com.vigo_be.modules.trip.model.Trip;
import com.vigo_be.modules.trip.model.TripMember;
import com.vigo_be.modules.trip.model.embedded.ItineraryDay;
import com.vigo_be.modules.trip.model.embedded.ItineraryItem;
import com.vigo_be.modules.trip.repository.TripRepository;
import com.vigo_be.modules.trip.repository.TripMemberRepository;
import com.vigo_be.modules.interaction.exception.InteractionException;
import java.lang.reflect.Proxy;
import java.util.List;
import java.util.Optional;
import org.bson.types.ObjectId;

class RulesWorkbookChecks {
  static int assertions = 0;
  static void check(boolean condition, String name) { assertions++; if (!condition) throw new AssertionError(name); }
  static void near(double actual, double expected, String name) { check(Math.abs(actual - expected) < .000001, name); }
  static void food() {
    var s = new FoodSuggestionScorer();
    String[] times = {"04:59", "05:00", "09:59", "10:00", "13:59", "14:00", "16:59", "17:00", "01:00", "24:00", "bad"};
    MealSlot[] slots = {MealSlot.DINNER, MealSlot.BREAKFAST, MealSlot.BREAKFAST, MealSlot.LUNCH, MealSlot.LUNCH, MealSlot.SNACK, MealSlot.SNACK, MealSlot.DINNER, MealSlot.DINNER, MealSlot.LUNCH, MealSlot.LUNCH};
    for (int i = 0; i < times.length; i++) check(s.inferMealSlot(times[i]) == slots[i], "meal boundary " + times[i]);
    check(s.inferMealSlot(null) == MealSlot.LUNCH, "null time fallback");
    near(s.distanceScore(null, 3000), .5, "missing distance neutral");
    near(s.distanceScore(0L, 3000), 1, "zero distance");
    near(s.distanceScore(3000L, 3000), .15, "radius boundary");
    near(s.distanceScore(6000L, 3000), .15 / Math.E, "outside radius");
    check(s.haversineMeters(0, 0, 0, 1) == 111195L, "independent 1 degree distance");
    var p = new Place(); p.setMealSlots(List.of(MealSlot.LUNCH));
    near(s.computeScore(0L, 3000, p, MealSlot.LUNCH, false), 100, "exact meal score");
    near(s.computeScore(3000L, 3000, p, MealSlot.DINNER, false), 29, "adjacent meal vector");
    p.setMealSlots(null);
    near(s.computeScore(null, 3000, p, MealSlot.LUNCH, false), 38, "missing metadata score");
    near(s.computeScore(null, 3000, p, MealSlot.LUNCH, true), 70, "keyword meal fallback");
  }
  static void roles() {
    var tripId = new ObjectId(); var itemId = new ObjectId(); var userId = new ObjectId();
    var trip = new Trip(); trip.setId(tripId);
    var item = new ItineraryItem(); item.setId(itemId); item.setVersion(1L);
    var day = new ItineraryDay(); day.setId(new ObjectId()); day.setItems(List.of(item)); trip.setItineraryDays(List.of(day));
    var selected = new TripMember[1];
    var trips = (TripRepository) Proxy.newProxyInstance(TripRepository.class.getClassLoader(), new Class<?>[]{TripRepository.class}, (o, m, a) -> { if (m.getName().equals("findById")) return Optional.of(trip); throw new UnsupportedOperationException(m.getName()); });
    var members = (TripMemberRepository) Proxy.newProxyInstance(TripMemberRepository.class.getClassLoader(), new Class<?>[]{TripMemberRepository.class}, (o, m, a) -> { if (m.getName().equals("findByTripIdAndUserId")) return Optional.ofNullable(selected[0]); throw new UnsupportedOperationException(m.getName()); });
    var access = new TripItineraryAccess(trips, members, null, null, null, null);
    for (var role : TripMember.TripRole.values()) {
      var member = new TripMember(); member.setId(new ObjectId()); member.setTripId(tripId); member.setUserId(userId); member.setRole(role); selected[0] = member;
      check(access.requireReadableItem(tripId, itemId, userId) != null, "read " + role);
      boolean denied = false;
      try { access.requireWritableItem(tripId, itemId, userId); } catch (InteractionException expected) { denied = true; }
      check(denied == (role == TripMember.TripRole.VIEWER), "write " + role);
    }
    for (String label : List.of("outsider", "system ADMIN without membership", "unknown membership")) {
      selected[0] = null; boolean denied = false;
      try { access.requireWritableItem(tripId, itemId, userId); } catch (InteractionException expected) { denied = true; }
      check(denied, "default deny " + label);
    }
    var broken = new TripMember(); broken.setId(new ObjectId()); broken.setTripId(tripId); broken.setUserId(userId); selected[0] = broken;
    boolean denied = false;
    try { access.requireWritableItem(tripId, itemId, userId); } catch (InteractionException expected) { denied = true; }
    check(denied, "null role denied");
  }
  public static void main(String[] args) {
    if (args[0].equals("roles")) roles(); else food();
    System.out.println("{\"ok\":true,\"assertions\":" + assertions + "}");
  }
}
