package strategy;

import java.util.List;

import model.Incident;
import model.Technician;

public interface AssignmentStrategy {
    Technician assign(Incident incident, List<Technician> technicians);
}