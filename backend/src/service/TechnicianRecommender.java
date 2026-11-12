package service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import model.Incident;
import model.Technician;

public class TechnicianRecommender {
    public List<Technician> recommend(Incident incident, List<Technician> team) {
        List<Technician> candidates = new ArrayList<>();
        for (Technician t : team) {
            if (t.hasSkill(incident.getCategory()) && t.hasCapacity()) {
                candidates.add(t);
            }
        }
        // rank: least-loaded (most available) first
        candidates.sort(Comparator.comparingInt(Technician::getActiveIncidents));
        return candidates;
    }
}