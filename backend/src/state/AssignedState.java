package state;
import model.Incident;

public class AssignedState extends IncidentState
{
    @Override
    public String getName()
    {
        return "Assigned";
    }
    @Override
    public IncidentState acknowledge(Incident incident)
    {
        return new AcknowledgedState();
    }
}

