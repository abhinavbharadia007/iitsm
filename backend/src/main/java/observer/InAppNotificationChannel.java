package observer;

import java.util.ArrayList;
import java.util.List;

public class InAppNotificationChannel implements NotificationChannel {
    private final List<String> inbox = new ArrayList<>();

    @Override
    public synchronized void send(String message) {
        inbox.add(message);
    }

    public synchronized List<String> getInbox() {
        return new ArrayList<>(inbox);
    }
}
