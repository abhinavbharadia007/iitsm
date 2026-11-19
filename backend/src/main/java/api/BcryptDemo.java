package api;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class BcryptDemo {
    public static void main(String[] args) {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

        String hash = encoder.encode("password123");
        System.out.println("Hash:        " + hash);
        System.out.println("Right match: " + encoder.matches("password123", hash));
        System.out.println("Wrong match: " + encoder.matches("wrongpass", hash));
    }
}