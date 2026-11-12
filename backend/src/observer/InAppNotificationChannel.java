package observer;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class InAppNotificationChannel implements NotificationChannel {
    private final List<String> inbox = new ArrayList<>();

    @Override
    public void send(String message) {
        inbox.add(message);
    }

    public List<String> getInbox() {
        return Collections.unmodifiableList(inbox);
    }
}