package observer;

public class EmailNotificationChannel implements NotificationChannel {
    private final ExternalEmailClient emailClient;
    private final String recipient;

    public EmailNotificationChannel(ExternalEmailClient emailClient, String recipient) {
        this.emailClient = emailClient;
        this.recipient = recipient;
    }

    @Override
    public void send(String message) {
        emailClient.deliver(recipient, "I-ITSM Incident Update", message);
    }
}
