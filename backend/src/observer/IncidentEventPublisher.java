package observer;

import java.util.ArrayList;
import java.util.List;

public class IncidentEventPublisher {
    private final List<IncidentObserver> observers = new ArrayList<>();

    public void subscribe(IncidentObserver observer) {
        observers.add(observer);
    }

    public void publish(IncidentEvent event) {
        for (IncidentObserver observer : observers) {
            observer.onEvent(event);
        }
    }
}