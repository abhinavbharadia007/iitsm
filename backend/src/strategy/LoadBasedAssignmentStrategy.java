package strategy;

import java.util.List;

import exception.NoAvailableTechnicianException;
import model.Incident;
import model.Technician;

public class LoadBasedAssignmentStrategy implements AssignmentStrategy {
    @Override
    public Technician assign(Incident incident, List<Technician> technicians) {
        Technician best = null;
        for (Technician t : technicians) {
            if (!t.hasSkill(incident.getCategory())) continue;
            if (!t.hasCapacity()) continue;
            if (best == null || t.getActiveIncidents() < best.getActiveIncidents())
                best = t;
        }
        if (best == null)
            throw new NoAvailableTechnicianException(
                "No technician with skill " + incident.getCategory() + " has capacity");
        return best;
    }
}