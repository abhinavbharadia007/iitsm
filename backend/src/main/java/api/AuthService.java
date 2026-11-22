package api;

import java.util.HashMap;
import java.util.Map;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import exception.InvalidInputException;
import model.Role;

public class AuthService {

    // One login account: username + email + HASHED password + role.
    public record Account(String username, String email, String passwordHash, Role role) {}

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final Map<String, Account> accounts = new HashMap<>();

    public AuthService() {
        seed("asha",  "asha@iitsm.com",  "demo123", Role.EMPLOYEE);
        seed("ravi",  "ravi@iitsm.com",  "demo123", Role.TECHNICIAN);
        seed("mira",  "mira@iitsm.com",  "demo123", Role.TECHNICIAN);
        seed("sam",   "sam@iitsm.com",   "demo123", Role.TECHNICIAN);
        seed("amit",  "amit@iitsm.com",  "demo123", Role.TECHNICIAN);
        seed("neha",  "neha@iitsm.com",  "demo123", Role.TECHNICIAN);
        seed("meera", "meera@iitsm.com", "demo123", Role.ADMINISTRATOR);
    }

    // Hash the password once and register the account under BOTH username and email.
    private void seed(String username, String email, String rawPassword, Role role) {
        Account account = new Account(username, email, encoder.encode(rawPassword), role);
        accounts.put(username, account);
        accounts.put(email, account);
    }

    // Verify a login (by username OR email). Returns the account, or throws on failure.
    public Account authenticate(String login, String rawPassword) {
        String key = (login == null) ? "" : login.trim().toLowerCase();
        Account account = accounts.get(key);
        if (account == null || !encoder.matches(rawPassword, account.passwordHash())) {
            throw new InvalidInputException("Invalid username or password");
        }
        return account;
    }
}