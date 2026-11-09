import java.util.EnumMap;
import java.util.Map;
import exception.InvalidInputException;
import exception.InvalidTransitionException;
import model.BusinessCriticality;
import model.Impact;
import model.Incident;
import model.Priority;
import model.Urgency;
import model.Service;
import model.SlaPolicy;
import strategy.PriorityStrategy;
import strategy.RuleBasedPriorityStrategy;

public class Main {
    public static void main(String[] args) {

        Map<Priority, SlaPolicy> policies = new EnumMap<>(Priority.class);
        policies.put(Priority.P1, new SlaPolicy(Priority.P1, 5, 30));
        policies.put(Priority.P2, new SlaPolicy(Priority.P2, 15, 120));
        policies.put(Priority.P3, new SlaPolicy(Priority.P3, 60, 480));
        policies.put(Priority.P4, new SlaPolicy(Priority.P4, 240, 1440));

        Incident inc = new Incident("INC10241", "Payment app unavailable", Priority.P1);
        inc.classify();
        inc.assign();
        System.out.println(inc.getId() + " is " + inc.getStatus());
        System.out.println("Resolve within " + policies.get(inc.getPriority()).getResolutionMinutes() + " min");

        Incident inc1 = new Incident("INC1024", "Payment app unavailable", Priority.P1);
        Incident inc2 = new Incident("INC2024", "Payment app unavailable", Priority.P1);
        Incident inc3 = new Incident("INC3024", "Payment app unavailable", Priority.P1);
        Incident inc4 = new Incident("INC4024", "Payment app unavailable", Priority.P1);

        System.out.println("Case 1: resolve a NEW incident");
        try {
            inc1.resolve();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 2: walking through the incident using the new changes");
        try {

            inc2.classify();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.assign();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.acknowledge();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.startWork();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.resolve();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.verify();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.close();
            System.out.println("INC2: " + inc2.getStatus());
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 3: resolve a CLOSED incident");
        try {
            inc2.resolve();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }
        System.out.println("Case 4: close() on a brand new incident");
        try {
            inc3.close();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }
        System.out.println("Case 5: calling assign on a NEW incident");
        try {
            inc4.assign();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("--- Priority strategy ---");
        PriorityStrategy strategy = new RuleBasedPriorityStrategy();

        System.out.println("Priority Case 1: " + strategy.calculate(
                Impact.HIGH, Urgency.LOW, BusinessCriticality.CRITICAL, 5));
        System.out.println("Priority Case 2: " + strategy.calculate(
                Impact.LOW, Urgency.LOW, BusinessCriticality.LOW, 200));
        System.out.println("Priority Case 3: " + strategy.calculate(
                Impact.CRITICAL, Urgency.CRITICAL, BusinessCriticality.CRITICAL, 1));
        System.out.println("Priority Case 4: " + strategy.calculate(
                Impact.MEDIUM, Urgency.MEDIUM, BusinessCriticality.MEDIUM, 1));
        System.out.println("Priority Case 5: " + strategy.calculate(
                Impact.LOW, Urgency.LOW, BusinessCriticality.LOW, 1));
        System.out.println("--- Service ---");
        Service payment = new Service("SVC-1", "Payment Application",
                "Card and UPI payments", BusinessCriticality.CRITICAL);
        System.out.println("Service: " + payment.getName()
                + " (" + payment.getCriticality() + ")");
        System.out.println("Priority via service: " + strategy.calculate(
                Impact.HIGH, Urgency.LOW, payment.getCriticality(), 5));
        try {
            new Service("SVC-2", " ", "x", BusinessCriticality.LOW);
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        try {
            new SlaPolicy(Priority.P1, 30, 5);
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }
    }

}
