package strategy;

import model.BusinessCriticality;
import model.Impact;
import model.Priority;
import model.Urgency;

public class RuleBasedPriorityStrategy implements PriorityStrategy {

    private int p1Threshold = 32;
    private int p2Threshold = 16;
    private int p3Threshold = 6;
    private int userBumpLimit = 50;

    public int getP1Threshold() { return p1Threshold; }
    public int getP2Threshold() { return p2Threshold; }
    public int getP3Threshold() { return p3Threshold; }
    public int getUserBumpLimit() { return userBumpLimit; }

    public void setP1Threshold(int v) { this.p1Threshold = v; }
    public void setP2Threshold(int v) { this.p2Threshold = v; }
    public void setP3Threshold(int v) { this.p3Threshold = v; }
    public void setUserBumpLimit(int v) { this.userBumpLimit = v; }


    @Override
    public Priority calculate(Impact impact, Urgency urgency,BusinessCriticality criticality, int affectedUsers) 
    {
      
        Priority result = basePriority(impact, urgency, criticality);
        result = applyFloor(result, impact, criticality);
        result = applyUserBump(result, affectedUsers);
        return result;
    }

    private Priority basePriority(Impact impact, Urgency urgency, BusinessCriticality criticality)
    {
        int score = impact.getWeight()*urgency.getWeight()*criticality.getWeight();
        if(score >= p1Threshold)
            return Priority.P1;
        else if( score >= p2Threshold && score < p1Threshold)
            return Priority.P2;
        else if (score >= p3Threshold && score < p2Threshold)
            return Priority.P3;
        else
            return Priority.P4;
    }

    private Priority applyFloor(Priority result, Impact impact, BusinessCriticality criticality)
    {
        boolean criticalService = criticality == BusinessCriticality.CRITICAL;
        boolean bigImpact = impact.compareTo(Impact.HIGH) >= 0;

        if(criticalService && bigImpact && result != Priority.P1)
            return Priority.P2;
        else
            return result;
    }

    private Priority applyUserBump(Priority result, int affectedUsers)
    {
        if(affectedUsers >= userBumpLimit && result.ordinal() > 0)
        {
            return Priority.values()[result.ordinal() - 1];
        }
        return result;

    }

}
