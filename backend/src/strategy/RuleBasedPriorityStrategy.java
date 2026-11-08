package strategy;

import model.BusinessCriticality;
import model.Impact;
import model.Priority;
import model.Urgency;

public class RuleBasedPriorityStrategy implements PriorityStrategy {

    private static final int P1_THRESHOLD = 32;
    private static final int P2_THRESHOLD = 16;
    private static final int P3_THRESHOLD = 6;
    private static final int USER_BUMP_LIMIT = 50;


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
        if(score >= P1_THRESHOLD)
            return Priority.P1;
        else if( score >= P2_THRESHOLD && score < P1_THRESHOLD)
            return Priority.P2;
        else if (score >= P3_THRESHOLD && score < P2_THRESHOLD)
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
        if(affectedUsers >= USER_BUMP_LIMIT && result.ordinal() > 0)
        {
            return Priority.values()[result.ordinal() - 1];
        }
        return result;

    }

}
