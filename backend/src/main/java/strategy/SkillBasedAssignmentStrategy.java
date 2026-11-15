package strategy;

import java.util.List;

import exception.NoAvailableTechnicianException;
import model.Incident;
import model.Technician;

public class SkillBasedAssignmentStrategy implements AssignmentStrategy {
    @Override
    public Technician assign(Incident incident, List<Technician> technicians) {
        for (Technician tech : technicians) {
            if (tech.hasSkill(incident.getCategory()) && tech.hasCapacity()) {
                return tech;
            }
        }
        throw new NoAvailableTechnicianException(
                "No technician with skill " + incident.getCategory() + " has capacity");
    }
}