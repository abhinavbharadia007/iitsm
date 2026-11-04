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

    public void resolve()
    {
        if(!status.equals("ASSIGNED"))
            throw new IllegalStateException("Cannot resolve incident in status " + status + " (must be ASSIGNED)");
        status = "RESOLVED";
    }
}

public class Main 
{
    public static void main(String[] args) 
    {
        Incident inc = new Incident("INC10241", "Payment app unavailable", Priority.P1);
        inc.assign();
        System.out.println(inc.getId() + " is " + inc.getStatus());
        System.out.println("Resolve within " + inc.getPriority().getResolutionMinutes() + " min");

        Incident inc1 = new Incident("INC1024", "Payment app unavailable", Priority.P1);
        Incident inc2 = new Incident("INC2024", "Payment app unavailable", Priority.P1);
        Incident inc3 = new Incident("INC3024", "Payment app unavailable", Priority.P1);

        
        inc2.assign();
        inc3.assign();
        inc3.resolve();
        
        
        System.out.println("Case 1: resolve a NEW incident");
        try 
        {
            inc1.resolve();
        }catch (IllegalStateException e) 
        {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 2: resolve a ASSIGNED incident");
        try 
        {
            inc2.resolve();
            System.out.println(inc2.getStatus());
        }catch (IllegalStateException e) 
        {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 3: resolve a RESOLVED incident");
        try 
        {
            inc3.resolve();
        }catch (IllegalStateException e) 
        {
            System.out.println("Blocked: " + e.getMessage());
        }
    }
}
