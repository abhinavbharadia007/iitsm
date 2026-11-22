package api;

import ai.AiTriageService;
import ai.GeminiClient;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
public class AiController {
    private final AiTriageService ai = new AiTriageService(
        new GeminiClient(
            System.getenv("GEMINI_API_KEY"),
            System.getenv().getOrDefault("GEMINI_MODEL", "gemini-2.0-flash")));

    @PostMapping("/ai/classify")
    public Map<String, String> classify(@RequestBody Map<String, String> body) {
        return Map.of("category", ai.classify(body.getOrDefault("description", "")));
    }

    @PostMapping("/ai/suggest-resolution")
    public Map<String, String> suggestResolution(@RequestBody Map<String, String> body) {
        return Map.of("suggestion", ai.suggestResolution(
            body.getOrDefault("title", ""),
            body.getOrDefault("description", "")));
    }
}