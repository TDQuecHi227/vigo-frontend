import com.vigo_be.modules.finance.service.FinanceSplitCalculator;
import com.vigo_be.modules.finance.model.Expense;
import org.bson.types.ObjectId;
import java.util.List;

class FinanceWorkbookChecks {
  public static void main(String[] args) {
    var calculator = new FinanceSplitCalculator();
    var ids = List.of(new ObjectId("64b000000000000000000001"), new ObjectId("64b000000000000000000002"), new ObjectId("64b000000000000000000003"));
    try {
      var shares = calculator.calculateShares(100000L, Expense.SplitMethod.EQUAL, ids);
      if (shares.size() != 3 || shares.stream().mapToLong(s -> s.getAmount().longValueExact()).sum() != 100000L) throw new IllegalStateException("Equal split total mismatch");
      var large = calculator.calculateShares(1000000000000L, Expense.SplitMethod.EQUAL, ids);
      if (large.stream().mapToLong(s -> s.getAmount().longValueExact()).sum() != 1000000000000L) throw new IllegalStateException("Large amount split mismatch");
      boolean ratio = java.util.Arrays.stream(Expense.SplitMethod.values()).anyMatch(method -> method.name().equals("RATIO") || method.name().equals("PERCENTAGE"));
      System.out.println("{\"equal100000By3\":true,\"largeIntegerTotal\":true,\"ratioSupported\":" + ratio + ",\"ok\":" + ratio + "}");
    } catch (Exception error) {
      System.out.println("{\"ok\":false,\"reason\":\"Unit vector failed\",\"errorType\":\"" + error.getClass().getSimpleName() + "\"}");
    }
  }
}
