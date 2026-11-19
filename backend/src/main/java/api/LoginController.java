package api;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import exception.ItsmException;

@RestController
public class LoginController {

    private final AuthService authService = new AuthService();
    private final JwtService jwtService = new JwtService();

    public record LoginRequest(String username, String password) {}

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            AuthService.Account account =
                    authService.authenticate(request.username(), request.password());

            String token = jwtService.createToken(account.username(), account.role().name());

            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "username", account.username(),
                    "role", account.role().name()));
        } catch (ItsmException e) {
            // Bad credentials → 401 Unauthorized (the correct code for a failed login).
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        }
    }
}