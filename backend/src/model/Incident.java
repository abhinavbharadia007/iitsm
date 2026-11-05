package model;

public class Incident {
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
