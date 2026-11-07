package state;
import model.Incident;

public class AcknowledgedState extends IncidentState
{
    @Override
    public String getName()
    {
        return "ACKNOWLEDGED";
    }
    @Override
    public IncidentState startWork(Incident incident)
    {
        return new InProgressState();
    }
}

