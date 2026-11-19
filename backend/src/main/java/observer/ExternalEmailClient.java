package observer;

public class ExternalEmailClient {
    public void deliver(String toAddress, String subject, String body) {
        System.out.println("[EMAIL] To: " + toAddress + " | Subject: " + subject + " | " + body);
    }
}
