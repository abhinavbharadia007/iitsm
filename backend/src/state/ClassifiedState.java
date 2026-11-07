package state;
import model.Incident;

public class ClassifiedState extends IncidentState
{
    @Override
    public String getName()
    {
        return "CLASSIFIED";
    }
    @Override
    public IncidentState assign(Incident incident)
    {
        return new AssignedState();
    }
}
