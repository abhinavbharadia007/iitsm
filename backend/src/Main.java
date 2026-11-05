import model.Incident;
import model.Priority;

public class Main 
{
    public static void main(String[] args) 
    {
        Incident inc = new Incident("INC10241", "Payment app unavailable", Priority.P1);
        inc.assign();
        System.out.println(inc.getId() + " is " + inc.getStatus());
        System.out.println("Resolve within " + inc.getPriority().getResolutionMinutes() + " min");

        Incident inc1 = new Incident("INC1024", "Payment app unavailable", Priority.P1);
        Incident inc2 = new Incident("INC2024", "Payment app unavailable", Priority.P1);
        Incident inc3 = new Incident("INC3024", "Payment app unavailable", Priority.P1);

        
        inc2.assign();
        inc3.assign();
        inc3.resolve();
        
        
        System.out.println("Case 1: resolve a NEW incident");
        try 
        {
            inc1.resolve();
        }catch (IllegalStateException e) 
        {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 2: resolve a ASSIGNED incident");
        try 
        {
            inc2.resolve();
            System.out.println(inc2.getStatus());
        }catch (IllegalStateException e) 
        {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 3: resolve a RESOLVED incident");
        try 
        {
            inc3.resolve();
        }catch (IllegalStateException e) 
        {
            System.out.println("Blocked: " + e.getMessage());
        }
    }
}
