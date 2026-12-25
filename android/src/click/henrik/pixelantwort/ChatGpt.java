package click.henrik.pixelantwort;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.Base64;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.spec.RSAPublicKeySpec;
import java.util.Arrays;
import java.util.UUID;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Anmeldung mit ChatGPT für quelloffene Apps (developers.openai.com/siwc/token-sharing-open-source): OAuth im Browser mit PKCE,
 * Rückkehr über 127.0.0.1. Die App sieht nie ein Passwort. Die Ausweise liegen verschlüsselt auf dem Gerät und kommen nie in die Web-Oberfläche.
 */
class ChatGpt {
    static final String API = "https://api.openai.com/v1";
    private static final String AUS = "https://auth.openai.com", ANMELDEN = AUS + "/api/accounts/authorize", TOKEN = AUS + "/api/accounts/oauth/token", WEG = AUS + "/api/accounts/oauth/revoke", SCHLUESSEL = AUS + "/.well-known/jwks.json";
    private static final String PFAD = "/auth/callback", RECHTE = "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct", ABO = "chatgpt.tokens.use.direct";
    /** Die Anmeldung ist endgültig ungültig, der Mensch muss sich neu anmelden. */
    static class Abgemeldet extends IOException { Abgemeldet() { super("abgemeldet"); } }

    private final Zugang tresor; private final SharedPreferences p; private final SecureRandom zufall = new SecureRandom();
    private volatile ServerSocket lauscher;

    ChatGpt(Context c) { tresor = new Zugang(c, "chatgpt"); p = c.getSharedPreferences("chatgpt-konto", Context.MODE_PRIVATE); }

    boolean da() { return tresor.da(); }
    String konto() { return p.getString("email", ""); }

    private String wuerfeln() { byte[] b = new byte[32]; zufall.nextBytes(b); return b64(b); }
    private static String b64(byte[] b) { return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING); }
    private synchronized String geraet() { String h = p.getString("geraet", ""); if (h.isEmpty()) { h = "urn:uuid:" + UUID.randomUUID(); p.edit().putString("geraet", h).apply(); } return h; }

    // ---------- Anmelden ----------
    /** Öffnet die Anmeldeseite über oeffnen und meldet am Ende "", wenn alles geklappt hat, sonst einen Satz für den Menschen. */
    void anmelden(Consumer<Uri> oeffnen, Consumer<String> ergebnis) {
        abbrechen(); new Thread(() -> { String t; try { t = ablauf(oeffnen); } catch (SocketTimeoutException e) { t = "Die Anmeldung hat zu lange gedauert. Versuch es noch einmal."; } catch (IOException e) { t = "Keine Verbindung zu ChatGPT. Versuch es noch einmal."; } catch (Exception e) { t = "Die Anmeldung hat nicht geklappt. Versuch es noch einmal."; } if (t != null) ergebnis.accept(t); }, "chatgpt-anmeldung").start();
    }
    void abbrechen() { ServerSocket s = lauscher; lauscher = null; if (s != null) try { s.close(); } catch (IOException e) { /* war schon zu */ } }

    private String ablauf(Consumer<Uri> oeffnen) throws Exception {
        String lage = wuerfeln(), einmal = wuerfeln(), pruefer = wuerfeln(), kunde = p.getString("kunde", "");
        String probe = b64(MessageDigest.getInstance("SHA-256").digest(pruefer.getBytes(StandardCharsets.US_ASCII)));
        ServerSocket s = new ServerSocket(0, 4, InetAddress.getByName("127.0.0.1")); lauscher = s;
        try {
            String zurueck = "http://127.0.0.1:" + s.getLocalPort() + PFAD;
            Uri.Builder u = Uri.parse(ANMELDEN).buildUpon().appendQueryParameter("client_id", kunde.isEmpty() ? "dynamic_agent_client" : kunde).appendQueryParameter("ext_agent_host_id", geraet())
                .appendQueryParameter("response_type", "code").appendQueryParameter("redirect_uri", zurueck).appendQueryParameter("scope", RECHTE).appendQueryParameter("resource", API)
                .appendQueryParameter("state", lage).appendQueryParameter("nonce", einmal).appendQueryParameter("code_challenge_method", "S256").appendQueryParameter("code_challenge", probe);
            if (kunde.isEmpty()) u.appendQueryParameter("agent_name_hint", "BitDraw"); else if (!konto().isEmpty()) u.appendQueryParameter("login_hint", konto());
            oeffnen.accept(u.build());
            Uri a = warten(s, lage); if (a == null) return lauscher == s ? "Die Anmeldung hat zu lange gedauert. Versuch es noch einmal." : null;   // null: eine neue Anmeldung hat diese abgelöst
            if (a.getQueryParameter("error") != null) return "access_denied".equals(a.getQueryParameter("error")) ? "Du hast die Anmeldung abgebrochen." : "ChatGPT hat die Anmeldung abgelehnt.";
            String neu = a.getQueryParameter("client_id"), code = a.getQueryParameter("code"); if (code == null) return "Die Anmeldung kam unvollständig zurück. Versuch es noch einmal.";
            if (kunde.isEmpty()) { if (neu == null || neu.isEmpty() || neu.equals("dynamic_agent_client")) return "Die Anmeldung kam unvollständig zurück. Versuch es noch einmal."; kunde = neu; p.edit().putString("kunde", kunde).apply(); }
            else if (neu != null && !neu.equals(kunde)) return "Die Anmeldung gehört nicht zu dieser App. Versuch es noch einmal.";
            JSONObject t = tokenHolen("grant_type", "authorization_code", "client_id", kunde, "code", code, "code_verifier", pruefer, "redirect_uri", zurueck, "resource", API);
            JSONObject wer = ausweisPruefen(t.getString("id_token"), kunde, einmal);
            if (!Arrays.asList(t.optString("scope").split(" ")).contains(ABO)) return "Du bist angemeldet, hast BitDraw aber nicht erlaubt, dein ChatGPT-Abo zu benutzen. Melde dich noch einmal an und erlaube es.";
            speichern(t, kunde); p.edit().putString("email", wer.optString("email")).putString("wer", wer.getString("sub")).apply(); return "";
        } finally { if (lauscher == s) lauscher = null; try { s.close(); } catch (IOException e) { /* war schon zu */ } }
    }

    /** Wartet bis zu zehn Minuten auf den Browser. Nur die richtige Adresse mit dem richtigen state zählt, alles andere bekommt 404. */
    private Uri warten(ServerSocket s, String lage) throws IOException {
        long bis = System.currentTimeMillis() + 600_000;
        while (lauscher == s) {
            int rest = (int) (bis - System.currentTimeMillis()); if (rest <= 0) return null; s.setSoTimeout(rest);
            try (Socket k = s.accept()) {
                k.setSoTimeout(5000); BufferedReader r = new BufferedReader(new InputStreamReader(k.getInputStream(), StandardCharsets.US_ASCII)); String z = r.readLine(); if (z == null || z.length() > 8000) continue; for (String h = r.readLine(); h != null && !h.isEmpty(); h = r.readLine()) { /* Kopfzeilen sind egal */ }
                String[] t = z.split(" "); Uri u = t.length > 1 && t[0].equals("GET") ? Uri.parse("http://127.0.0.1" + t[1]) : null; boolean gut = u != null && PFAD.equals(u.getPath()) && u.getQueryParameter("state") != null && MessageDigest.isEqual(u.getQueryParameter("state").getBytes(StandardCharsets.UTF_8), lage.getBytes(StandardCharsets.UTF_8));
                byte[] b = (gut ? SEITE : "Nicht gefunden").getBytes(StandardCharsets.UTF_8); OutputStream o = k.getOutputStream();
                o.write(("HTTP/1.1 " + (gut ? "200 OK" : "404 Not Found") + "\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + b.length + "\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII)); o.write(b); o.flush(); if (gut) return u;
            } catch (SocketTimeoutException e) { if (System.currentTimeMillis() >= bis) return null; } catch (IOException e) { if (s.isClosed()) return null; }
        }
        return null;
    }
    private static final String SEITE = "<!doctype html><html lang=de><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>BitDraw</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:20px;text-align:center;background:#080b20;color:#eef;font:19px/1.45 system-ui,sans-serif;padding:24px}a{display:block;padding:16px 24px;border-radius:16px;background:#ffc46b;color:#080b20;font-weight:800;text-decoration:none}</style><p>Fertig. Du kannst zurück zu BitDraw.</p><a href='intent://zurueck#Intent;scheme=bitdraw;package=click.henrik.pixelantwort;end'>Zurück zu BitDraw</a></html>";

    // ---------- Ausweis prüfen: Unterschrift, Aussteller, Empfänger, Ablauf und die einmalige Zahl dieser Anmeldung ----------
    private static JSONObject ausweisPruefen(String t, String kunde, String einmal) throws Exception {
        String[] q = t.split("\\."); if (q.length != 3) throw new SecurityException("Form"); int f = Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING;
        JSONObject kopf = new JSONObject(new String(Base64.decode(q[0], f), StandardCharsets.UTF_8)), w = new JSONObject(new String(Base64.decode(q[1], f), StandardCharsets.UTF_8)); if (!"RS256".equals(kopf.optString("alg"))) throw new SecurityException("Verfahren");
        JSONArray k = new JSONObject(holen(SCHLUESSEL, null)).getJSONArray("keys"); boolean echt = false;
        for (int i = 0; i < k.length() && !echt; i++) { JSONObject e = k.getJSONObject(i); if (!"RSA".equals(e.optString("kty")) || !kopf.optString("kid").equals(e.optString("kid"))) continue; Signature s = Signature.getInstance("SHA256withRSA"); s.initVerify(KeyFactory.getInstance("RSA").generatePublic(new RSAPublicKeySpec(new BigInteger(1, Base64.decode(e.getString("n"), f)), new BigInteger(1, Base64.decode(e.getString("e"), f))))); s.update((q[0] + "." + q[1]).getBytes(StandardCharsets.US_ASCII)); echt = s.verify(Base64.decode(q[2], f)); }
        Object aud = w.opt("aud"); boolean fuerUns = kunde.equals(aud); if (aud instanceof JSONArray) for (int i = 0; i < ((JSONArray) aud).length(); i++) fuerUns |= kunde.equals(((JSONArray) aud).opt(i));
        long jetzt = System.currentTimeMillis() / 1000; if (!echt || !AUS.equals(w.optString("iss")) || !fuerUns || w.optLong("exp") < jetzt - 300 || !einmal.equals(w.optString("nonce")) || w.optString("sub").isEmpty()) throw new SecurityException("Ausweis"); return w;
    }

    // ---------- Ausweise aufbewahren und erneuern ----------
    private void speichern(JSONObject t, String kunde) throws Exception { tresor.setzen(new JSONObject().put("kunde", kunde).put("zugriff", t.getString("access_token")).put("erneuern", t.getString("refresh_token")).put("bis", System.currentTimeMillis() + t.optLong("expires_in", 3600) * 1000).toString()); }
    /** Gültiger Zugriff, wenn nötig vorher erneuert. Immer nur einer zugleich, denn jeder Erneuerungsschein gilt nur einmal. */
    synchronized String zugriff(String verbraucht) throws IOException {
        try {
            String d = tresor.lesen(); if (d.isEmpty()) throw new Abgemeldet(); JSONObject j = new JSONObject(d); String z = j.getString("zugriff"); if (j.getLong("bis") - 120_000 > System.currentTimeMillis() && !z.equals(verbraucht)) return z;
            JSONObject t = tokenHolen("grant_type", "refresh_token", "client_id", j.getString("kunde"), "refresh_token", j.getString("erneuern"), "resource", API); if (t.optString("refresh_token").isEmpty()) t.put("refresh_token", j.getString("erneuern")); speichern(t, j.getString("kunde")); return t.getString("access_token");
        } catch (Abgemeldet e) { tresor.weg(); throw e; } catch (IOException e) { throw e; } catch (Exception e) { throw new IOException(e); }
    }
    private static final String ENDE = " invalid_grant invalid_refresh_token token_expired refresh_token_expired refresh_token_invalidated refresh_token_reused ";
    private static JSONObject tokenHolen(String... f) throws IOException, JSONException {
        HttpURLConnection v = senden(TOKEN, f); try { int c = v.getResponseCode(); if (c == 200) return new JSONObject(lesen(v.getInputStream(), 100_000)); String t = lesen(v.getErrorStream(), 20_000), a = ""; try { Object e = new JSONObject(t).opt("error"); a = e instanceof JSONObject ? ((JSONObject) e).optString("code") : String.valueOf(e); } catch (JSONException x) { /* keine lesbare Antwort */ } if (!a.isEmpty() && ENDE.contains(" " + a + " ")) throw new Abgemeldet(); throw new IOException("Status " + c); } finally { v.disconnect(); }
    }
    private static HttpURLConnection senden(String adresse, String... f) throws IOException {
        Uri.Builder b = new Uri.Builder(); for (int i = 0; i < f.length; i += 2) b.appendQueryParameter(f[i], f[i + 1]); byte[] d = b.build().getEncodedQuery().getBytes(StandardCharsets.UTF_8);
        HttpURLConnection v = (HttpURLConnection) new URL(adresse).openConnection(); v.setConnectTimeout(15_000); v.setReadTimeout(30_000); v.setInstanceFollowRedirects(false); v.setRequestMethod("POST"); v.setDoOutput(true); v.setRequestProperty("Content-Type", "application/x-www-form-urlencoded"); v.setRequestProperty("Accept", "application/json"); v.setFixedLengthStreamingMode(d.length); try (OutputStream o = v.getOutputStream()) { o.write(d); } return v;
    }
    private static String holen(String adresse, String zugriff) throws IOException {
        HttpURLConnection v = (HttpURLConnection) new URL(adresse).openConnection(); v.setConnectTimeout(15_000); v.setReadTimeout(20_000); v.setInstanceFollowRedirects(false); if (zugriff != null) v.setRequestProperty("Authorization", "Bearer " + zugriff);
        try { if (v.getResponseCode() != 200) throw new IOException("Status " + v.getResponseCode()); return lesen(v.getInputStream(), 2_000_000); } finally { v.disconnect(); }
    }
    private static String lesen(InputStream i, int max) throws IOException { if (i == null) return ""; try (BufferedReader r = new BufferedReader(new InputStreamReader(i, StandardCharsets.UTF_8))) { StringBuilder s = new StringBuilder(); char[] b = new char[8192]; int n; while ((n = r.read(b)) > 0 && s.length() < max) s.append(b, 0, n); return s.toString(); } }

    /** Welche Modelle dieses Konto benutzen darf: [{slug, name}], Reihenfolge von OpenAI */
    String modelle() throws IOException {
        try { JSONArray m = new JSONObject(holen(API + "/models", zugriff(null))).optJSONArray("models"), L = new JSONArray(); if (m != null) for (int i = 0; i < m.length(); i++) { JSONObject e = m.getJSONObject(i); if ("list".equals(e.optString("visibility", "list")) && !e.optString("slug").isEmpty()) L.put(new JSONObject().put("slug", e.getString("slug")).put("name", e.optString("display_name", e.getString("slug")))); } return L.toString(); } catch (JSONException e) { throw new IOException(e); }
    }
    /** Meldet bei OpenAI ab und löscht die Ausweise hier. Falsch heißt: Hier ist alles weg, OpenAI hat es aber nicht bestätigt. */
    synchronized boolean abmelden() {
        boolean gut = false; try { JSONObject j = new JSONObject(tresor.lesen()); for (int i = 0; i < 2 && !gut; i++) { HttpURLConnection v = null; try { v = senden(WEG, "token", j.getString("erneuern"), "token_type_hint", "refresh_token", "client_id", j.getString("kunde")); gut = v.getResponseCode() == 200; } catch (IOException e) { /* noch ein Versuch */ } finally { if (v != null) v.disconnect(); } } } catch (JSONException e) { /* nichts gespeichert */ }
        tresor.weg(); return gut;
    }
}
