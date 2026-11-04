enum Priority {
    P1(5, 30), P2(15, 120), P3(60, 480), P4(240, 1440);

    private final int responseMinutes;
    private final int resolutionMinutes;

    Priority(int responseMinutes, int resolutionMinutes) {
        this.responseMinutes = responseMinutes;
        this.resolutionMinutes = resolutionMinutes;
    }

    public int getResolutionMinutes() { return resolutionMinutes; }
}

class Incident {
    private final String id;
    private final String description;
    private final Priority priority;
    private String status = "NEW";

    public Incident(String id, String description, Priority priority) {
        this.id = id;
        this.description = description;
        this.priority = priority;
    }

    public String getId() { return id; }
    public String getStatus() { return status; }
    public Priority getPriority() { return priority; }

    public void assign() {
        if (!status.equals("NEW"))
            throw new IllegalStateException("Only a NEW incident can be assigned");
        status = "ASSIGNED";
    }
}

public class Main {
    public static void main(String[] args) {
        Incident inc = new Incident("INC1024", "Payment app unavailable", Priority.P1);
        inc.assign();
        System.out.println(inc.getId() + " is " + inc.getStatus());
        System.out.println("Resolve within " + inc.getPriority().getResolutionMinutes() + " min");
    }
}
