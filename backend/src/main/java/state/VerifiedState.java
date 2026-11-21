package state;
import model.Incident;

public class VerifiedState extends IncidentState
{
    @Override
    public String getName()
    {
        return "VERIFIED";
    }
    @Override
public IncidentState close(Incident incident)
    {
        return new ClosedState();
    }
    @Override
    public IncidentState reopen(Incident incident)
    {
        return new InProgressState();
    }
}
