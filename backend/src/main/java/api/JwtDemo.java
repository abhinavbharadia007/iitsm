package api;

public class JwtDemo {
    public static void main(String[] args) {
        JwtService jwt = new JwtService();
        String token = jwt.createToken("ADMIN-1", "ADMINISTRATOR");
        System.out.println("Token: " + token);
        System.out.println("User:  " + jwt.getUserId(token));
        System.out.println("Role:  " + jwt.getRole(token));
    }
}