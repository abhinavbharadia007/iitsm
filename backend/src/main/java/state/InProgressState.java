package state;
import model.Incident;

public class InProgressState extends IncidentState
{
    @Override
    public String getName()
    {
        return "IN_PROGRESS";
    }
    @Override
    public IncidentState resolve(Incident incident)
    {
        return new ResolvedState();
    }
}
