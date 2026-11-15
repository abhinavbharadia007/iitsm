package state;
import model.Incident;

public class ClosedState extends IncidentState
{
    @Override
    public String getName()
    {
        return "CLOSED";
    }
}
