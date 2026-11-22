package ai;

public class AiTriageService {
    private final GeminiClient gemini;

    public AiTriageService(GeminiClient gemini) {
        this.gemini = gemini;
    }

    public String classify(String description) {
        if (gemini.isConfigured()) {
            try {
                String prompt = "You are an IT service desk triage assistant. "
                    + "Classify the incident into exactly one code: HW (hardware), "
                    + "SW (software), NET (network), or ACC (access/accounts). "
                    + "Reply with only the code.\n\nIncident: " + description;
                String answer = gemini.ask(prompt).toUpperCase();
                for (String code : new String[]{"NET", "ACC", "HW", "SW"}) {
                    if (answer.contains(code)) return code;
                }
            } catch (Exception e) {
                System.out.println("[AI] classify fell back to rules: " + e.getMessage());
            }
        }
        return keywordClassify(description);
    }

    public String suggestResolution(String title, String description) {
        if (gemini.isConfigured()) {
            try {
                String prompt = "You are an experienced IT support engineer. "
                    + "Give concise step-by-step troubleshooting for this incident, "
                    + "max 5 short steps.\n\nTitle: " + title + "\nDescription: " + description;
                return gemini.ask(prompt);
            } catch (Exception e) {
                System.out.println("[AI] suggestResolution fell back: " + e.getMessage());
            }
        }
        return "No AI suggestion available — follow standard triage for this category.";
    }

    private String keywordClassify(String text) {
        String t = text == null ? "" : text.toLowerCase();
        if (t.contains("password") || t.contains("login") || t.contains("access") || t.contains("account")) return "ACC";
        if (t.contains("network") || t.contains("wifi") || t.contains("internet") || t.contains("vpn")) return "NET";
        if (t.contains("laptop") || t.contains("screen") || t.contains("printer") || t.contains("turn on") || t.contains("hardware")) return "HW";
        return "SW";
    }
}