package service;

import java.util.List;

import factory.IncidentFactory;
import model.Incident;
import model.IncidentRequest;
import model.Technician;
import model.User;
import observer.IncidentEvent;
import observer.IncidentEventPublisher;
import strategy.AssignmentStrategy;

public class IncidentService {
    private final IncidentFactory factory;
    private final AssignmentStrategy assignmentStrategy;
    private final List<Technician> team;
    private final IncidentEventPublisher publisher;
    private int counter = 0;

    public IncidentService(IncidentFactory factory, AssignmentStrategy assignmentStrategy,
                           List<Technician> team, IncidentEventPublisher publisher) {
        this.factory = factory;
        this.assignmentStrategy = assignmentStrategy;
        this.team = team;
        this.publisher = publisher;
    }

    public Incident report(IncidentRequest request, User reporter) {
        String id = "INC" + (++counter);
        Incident incident = factory.create(id, request, reporter);
        publisher.publish(new IncidentEvent(id, reporter.getId(), "REPORT", "-", incident.getStatus()));
        return incident;
    }

    public void classify(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.classify();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "CLASSIFY", from, incident.getStatus()));
    }

    public Technician assign(Incident incident, String actorId) {
        String from = incident.getStatus();
        Technician chosen = assignmentStrategy.assign(incident, team);
        incident.assign();
        incident.assignTo(chosen);
        chosen.assignOne();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "ASSIGN", from, incident.getStatus()));
        return chosen;
    }
}