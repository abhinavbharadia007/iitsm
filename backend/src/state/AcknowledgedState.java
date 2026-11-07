package state;
import model.Incident;

public class AcknowledgedState extends IncidentState
{
    @Override
    public String getName()
    {
        return "ASSIGNED";
    }
    @Override
    public IncidentState startWork(Incident incident)
    {
        return new InProgressState();
    }
}

