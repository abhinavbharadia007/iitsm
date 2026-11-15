package state;
import model.Incident;

public class NewState extends IncidentState
{
    @Override 
    public String getName()
    {
        return "NEW";
    }
    @Override 
        public IncidentState classify(Incident incident) 
        {
            return new ClassifiedState();
        
        }
    


}
