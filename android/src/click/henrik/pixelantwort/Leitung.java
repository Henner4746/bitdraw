package click.henrik.pixelantwort;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;
import org.json.JSONException;
import org.json.JSONObject;

/** Eine Anfrage an die Claude-API. Reicht die Ereignisse des Datenstroms einzeln weiter. */
class Leitung implements Runnable {
    private static final String API = "https://api.anthropic.com/v1/", STAND = "2026-10-21";
    private final String schluessel, koerper;
    private final boolean ersatz;
    private final Consumer<String> aus;
    private final Runnable fertig;
    private volatile boolean gestoppt;
    private volatile HttpURLConnection v;

    Leitung(String schluessel, String koerper, boolean ersatz, Consumer<String> aus, Runnable fertig) { this.schluessel = schluessel; this.koerper = koerper; this.ersatz = ersatz; this.aus = aus; this.fertig = fertig; }

    private static HttpURLConnection verbinden(String pfad, String schluessel) throws IOException {
        HttpURLConnection v = (HttpURLConnection) new URL(API + pfad).openConnection();
        v.setConnectTimeout(15_000); v.setReadTimeout(120_000); v.setInstanceFollowRedirects(false);
        v.setRequestProperty("x-api-key", schluessel); v.setRequestProperty("anthropic-version", STAND);
        return v;
    }
    /** Kostenlose Abfrage der Modelle: 200 = Schlüssel gilt, 401 = unbekannt, 0 = keine Verbindung. */
    static int pruefen(String schluessel) {
        HttpURLConnection v = null;
        try { v = verbinden("models?limit=1", schluessel); return v.getResponseCode(); } catch (IOException e) { return 0; } finally { if (v != null) v.disconnect(); }
    }

    void stopp() { gestoppt = true; HttpURLConnection q = v; if (q != null) new Thread(q::disconnect).start(); }
    private void ab(String e) { if (!gestoppt) aus.accept(e); }

    @Override public void run() {
        try {
            v = verbinden("messages", schluessel);
            v.setRequestMethod("POST"); v.setDoOutput(true);
            v.setRequestProperty("Content-Type", "application/json"); v.setRequestProperty("Accept", "text/event-stream");
            if (ersatz) v.setRequestProperty("anthropic-beta", "server-side-fallback-2026-07-01");
            byte[] b = koerper.getBytes(StandardCharsets.UTF_8); v.setFixedLengthStreamingMode(b.length);
            try (OutputStream o = v.getOutputStream()) { o.write(b); }
            int c = v.getResponseCode();
            if (c != 200) { fehler(c, lesen(v.getErrorStream())); return; }
            try (BufferedReader r = new BufferedReader(new InputStreamReader(v.getInputStream(), StandardCharsets.UTF_8))) {
                String z;
                while (!gestoppt && (z = r.readLine()) != null) {
                    if (!z.startsWith("data:")) continue;
                    String d = z.substring(5).trim();
                    // Gedanken, Suchanfragen und ganze Suchergebnisse braucht die Oberfläche nicht
                    if (d.contains("\"thinking_delta\"") || d.contains("\"signature_delta\"") || d.contains("\"web_search_tool_result\"") || d.startsWith("{\"type\":\"ping\"")) continue;
                    ab(d);
                }
            }
            ab("{\"type\":\"zu\"}");
        } catch (IOException e) { fehler(0, ""); }
        finally { HttpURLConnection q = v; if (q != null) q.disconnect(); fertig.run(); }
    }

    private void fehler(int status, String text) {
        JSONObject f = new JSONObject();
        try { JSONObject e; try { e = new JSONObject(text).optJSONObject("error"); } catch (JSONException x) { e = null; } f.put("type", "fehler").put("status", status).put("error", e == null ? new JSONObject() : e); } catch (JSONException x) { return; }
        ab(f.toString());
    }
    private static String lesen(InputStream i) throws IOException {
        if (i == null) return "";
        try (BufferedReader r = new BufferedReader(new InputStreamReader(i, StandardCharsets.UTF_8))) { StringBuilder s = new StringBuilder(); String z; while ((z = r.readLine()) != null && s.length() < 20_000) s.append(z); return s.toString(); }
    }
}
