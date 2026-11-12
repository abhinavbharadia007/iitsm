package observer;

public class ConsoleNotificationChannel implements NotificationChannel {
    @Override
    public void send(String message) {
        System.out.println("[CONSOLE] " + message);
    }
}