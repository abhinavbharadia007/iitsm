package observer;

import java.util.List;

public class NotificationObserver implements IncidentObserver {
    private final List<NotificationChannel> channels;

    public NotificationObserver(List<NotificationChannel> channels) {
        this.channels = channels;
    }

    @Override
    public void onEvent(IncidentEvent event) {
        String message = "Incident " + event.getIncidentId() + " " + event.getAction()
                + ": " + event.getFromStatus() + " -> " + event.getToStatus();
        for (NotificationChannel channel : channels) {
            channel.send(message);
        }
    }
}