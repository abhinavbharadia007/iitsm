package state;
import model.Incident;

public class ResolvedState extends IncidentState
{
    @Override
    public String getName()
    {
        return "RESOLVED";
    }
    @Override
    public IncidentState verify(Incident incident)
    {
        return new VerifiedState();
    }
    @Override
    public IncidentState reopen(Incident incident)
    {
        return new InProgressState();
    }
}
