package strategy;

import model.BusinessCriticality;
import model.Impact;
import model.Priority;
import model.Urgency;

public interface PriorityStrategy 
{
    Priority calculate(Impact impact, Urgency urgency,BusinessCriticality criticality, int affectedUsers);
}