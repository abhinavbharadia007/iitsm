package model;
import state.IncidentState;
import state.NewState;

public class Incident {
    private final String id;
    private final String description;
    private final Priority priority;
    private IncidentState state = new NewState();

    public Incident(String id, String description, Priority priority) {
        this.id = id;
        this.description = description;
        this.priority = priority;
    }

    public String getId() { return id; }
    public String getStatus() { return state.getName(); }
    public Priority getPriority() { return priority; }

   public void classify()
   {
    state = state.classify(this);
   }
   public void assign()
   {
    state = state.assign(this);
   }
   public void acknowledge()
   {
    state = state.acknowledge(this);
   }
   public void startWork()
   {
    state = state.startWork(this);
   }
   public void resolve()
   {
    state = state.resolve(this);
   }
   public void verify()
   {
    state = state.verify(this);
   }
   public void close()
   {
    state = state.close(this);
   }
}
