package click.henrik.pixelantwort;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONObject;

/** Sucht neue Versionen, lädt sie und übergibt sie Android. Android prüft die Signatur: Fremde Pakete werden abgelehnt. */
public class Update extends BroadcastReceiver {
    private static final String QUELLE = "@UPDATE_URL@";   // setzt android/bauen.sh ein; leer = diese App sucht keine Updates
    private static final long ABSTAND = 3 * 3600_000L;
    private static Consumer<JSONObject> anzeige;   // die offene Oberfläche
    private static volatile boolean laeuft;

    static void zeigen(Consumer<JSONObject> a) { anzeige = a; }
    private static void sagen(String stand, SharedPreferences p) {
        Consumer<JSONObject> a = anzeige; if (a == null) return;
        try { a.accept(new JSONObject().put("stand", stand).put("name", p.getString("name", "")).put("neu", new JSONArray(p.getString("neu", "[]")))); } catch (org.json.JSONException e) { /* nichts zu melden */ }
    }
    private static SharedPreferences merker(Context c) { return c.getSharedPreferences("update", Context.MODE_PRIVATE); }
    private static File datei(Context c) { return new File(c.getCacheDir(), "update.apk"); }
    static int nummer(Context c) { try { return (int) c.getPackageManager().getPackageInfo(c.getPackageName(), 0).getLongVersionCode(); } catch (PackageManager.NameNotFoundException e) { return Integer.MAX_VALUE; } }
    static String name(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return ""; } }
    static boolean bereit(Context c) { return merker(c).getInt("nummer", 0) > nummer(c) && datei(c).exists(); }

    /** Fragt den Server höchstens alle drei Stunden, auf Wunsch sofort. */
    static void suchen(Context c, boolean sofort) {
        SharedPreferences p = merker(c); long jetzt = System.currentTimeMillis();
        if (bereit(c) && !sofort) { sagen("bereit", p); return; }
        if (QUELLE.isEmpty()) { if (sofort) sagen("fehler", p); return; }
        if (laeuft || (!sofort && Math.abs(jetzt - p.getLong("gesucht", 0)) < ABSTAND)) return;
        laeuft = true;
        new Thread(() -> {
            try {
                JSONObject v = new JSONObject(new String(laden("version.json", 20_000), StandardCharsets.UTF_8)); int n = v.getInt("nummer");
                p.edit().putLong("gesucht", jetzt).apply();
                if (n <= nummer(c)) { datei(c).delete(); sagen("aktuell", p); return; }
                String d = v.getString("datei"); if (!d.matches("pixel-antwort-[0-9]+\\.apk")) throw new IOException("Dateiname");
                byte[] apk = laden(d, 60_000_000); if (!hex(MessageDigest.getInstance("SHA-256").digest(apk)).equalsIgnoreCase(v.getString("sha256"))) throw new IOException("Prüfsumme");
                File halb = new File(c.getCacheDir(), "update.neu"); try (FileOutputStream o = new FileOutputStream(halb)) { o.write(apk); } if (!halb.renameTo(datei(c))) throw new IOException("Ablage");
                JSONArray neu = v.optJSONArray("neu"); p.edit().putInt("nummer", n).putString("name", v.optString("name")).putString("neu", neu == null ? "[]" : neu.toString()).apply();
                sagen("bereit", p);
            } catch (Exception e) { sagen("fehler", p); } finally { laeuft = false; }
        }).start();
    }
    private static byte[] laden(String pfad, int grenze) throws IOException {
        HttpURLConnection v = (HttpURLConnection) new URL(QUELLE + pfad).openConnection(); v.setConnectTimeout(10_000); v.setReadTimeout(30_000); v.setInstanceFollowRedirects(false); v.setUseCaches(false);
        try {
            if (v.getResponseCode() != 200) throw new IOException("Antwort " + v.getResponseCode());
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
            try (InputStream i = v.getInputStream()) { while ((n = i.read(b)) > 0) { o.write(b, 0, n); if (o.size() > grenze) throw new IOException("Zu groß"); } }
            return o.toByteArray();
        } finally { v.disconnect(); }
    }
    private static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }

    /** Übergibt das geladene Paket an Android. Seit Android 12 darf eine App sich selbst ohne Rückfrage aktualisieren. */
    static void installieren(Context c) {
        new Thread(() -> {
            SharedPreferences p = merker(c); PackageInstaller i = c.getPackageManager().getPackageInstaller();
            try {
                for (PackageInstaller.SessionInfo alt : i.getMySessions()) i.abandonSession(alt.getSessionId());
                PackageInstaller.SessionParams q = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); q.setAppPackageName(c.getPackageName()); q.setSize(datei(c).length());
                if (Build.VERSION.SDK_INT >= 31) q.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                int id = i.createSession(q);
                try (PackageInstaller.Session s = i.openSession(id)) {
                    try (InputStream e = new FileInputStream(datei(c)); OutputStream a = s.openWrite("app", 0, datei(c).length())) { byte[] b = new byte[16384]; int n; while ((n = e.read(b)) > 0) a.write(b, 0, n); s.fsync(a); }
                    s.commit(PendingIntent.getBroadcast(c, id, new Intent(c, Update.class), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
                }
            } catch (Exception e) { sagen("fehler", p); }
        }).start();
    }

    @Override public void onReceive(Context c, Intent i) {
        int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE); SharedPreferences p = merker(c);
        if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            // Rückfrage nur, wenn die App offen ist; im Hintergrund wartet der Knopf auf den nächsten Start
            Intent frage = i.getParcelableExtra(Intent.EXTRA_INTENT); p.edit().putBoolean("rueckfrage", true).apply();
            if (frage != null && Start.offen) c.startActivity(frage.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } else if (s != PackageInstaller.STATUS_SUCCESS) { if (s != PackageInstaller.STATUS_FAILURE_ABORTED) { datei(c).delete(); p.edit().remove("nummer").apply(); sagen("fehler", p); } else sagen("bereit", p); }
    }
}
