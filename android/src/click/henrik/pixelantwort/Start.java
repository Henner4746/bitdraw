package click.henrik.pixelantwort;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.text.InputType;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONObject;

/** Hülle um die Zeichen-App: liefert die Dateien aus dem APK aus und verbindet sie mit Android. */
public class Start extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int SPRACHE = 7, GALERIE = 8, KAMERA = 9;
    private final Map<Integer, File> pakete = new ConcurrentHashMap<>();   // Clips kommen in Stücken über die Brücke
    private int paketNr;
    private Uri fotoWartend;
    private WebView web;
    private FrameLayout rahmen;
    private String wartend; private boolean gesprochen;
    private int grund;
    private android.animation.ValueAnimator blende;
    private boolean geladen;
    private Zugang zugang;
    private ChatGpt gpt;
    static volatile boolean offen;
    private boolean fremd, willInstallieren;   // fremd: Teilen oder Sprache liegt gerade über der App
    private final Runnable still = this::stillInstallieren;
    private final Map<Integer, Leitung> leitungen = new ConcurrentHashMap<>();

    @Override protected void onCreate(Bundle alt) {
        super.onCreate(alt); stimme = new Stimme(this, () -> rufen("vomSprecher", ""));
        zugang = new Zugang(this); gpt = new ChatGpt(getApplicationContext());
        rahmen = new FrameLayout(this);
        grund = getColor(R.color.grund); rahmen.setBackgroundColor(grund);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        rahmen.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(rahmen);

        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            rahmen.setOnApplyWindowInsetsListener((v, i) -> {
                Insets r = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(r.left, r.top, r.right, r.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        schrift();
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bruecke(), "Huelle");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest a) {
                return HOST.equals(a.getUrl().getHost()) ? datei(a.getUrl().getPath()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest a) {
                if (HOST.equals(a.getUrl().getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, a.getUrl())); } catch (ActivityNotFoundException e) { melden("Kein Browser gefunden"); }
                return true;
            }
            @Override public void onPageFinished(WebView v, String url) { geladen = true; abgeben(); Update.zeigen(o -> rufen("vomUpdate", o.toString())); Update.suchen(getApplicationContext(), false); }
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) { recreate(); return true; }
        });
        annehmen(getIntent());
        web.loadUrl("https://" + HOST + "/index.html");
    }

    // Läuft kurz nach dem Verlassen der App, aber nie während einer Antwort oder solange Teilen und Sprache offen sind
    private void stillInstallieren() { if (!offen && !fremd && leitungen.isEmpty() && Update.bereit(this) && getPackageManager().canRequestPackageInstalls()) Update.installieren(getApplicationContext()); }

    private WebResourceResponse datei(String pfad) {
        String p = pfad.startsWith("/") ? pfad.substring(1) : pfad;
        String typ = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
        try { return new WebResourceResponse(typ, p.endsWith(".woff2") ? null : "utf-8", getAssets().open(p)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Nicht gefunden", null, null); }
    }

    // Eingabe in einem Android-Fenster: Der Schlüssel kommt nie in die Web-Oberfläche
    private void schluesselFragen() {
        EditText f = new EditText(this);
        f.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        f.setHint("sk-ant-…"); f.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        FrameLayout r = new FrameLayout(this); int p = (int) (22 * getResources().getDisplayMetrics().density); r.setPadding(p, p / 3, p, 0); r.addView(f);
        AlertDialog d = new AlertDialog.Builder(this).setTitle("API-Schlüssel").setMessage("Füge deinen Schlüssel aus der Claude Console ein. Er wird verschlüsselt auf diesem Handy gespeichert.").setView(r)
            .setNegativeButton("Abbrechen", null).setPositiveButton("Speichern", null).create();
        d.show();
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String s = f.getText().toString().trim();
            if (!s.matches("sk-ant-[A-Za-z0-9_-]{20,300}") || s.startsWith("sk-ant-admin") || s.startsWith("sk-ant-oat")) { f.setError("Das ist kein API-Schlüssel. Er beginnt mit sk-ant-api"); return; }
            ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0);
            d.dismiss();
            new Thread(() -> {
                int c = Leitung.pruefen(s); String t;
                if (c == 401) t = "Claude kennt diesen Schlüssel nicht. Bitte prüfe, ob du ihn ganz kopiert hast.";
                else try { zugang.setzen(s); t = c == 200 ? "Der Schlüssel funktioniert. Stell jetzt deine eigene Frage." : "Schlüssel gespeichert. Prüfen ging gerade nicht, vielleicht fehlt die Verbindung."; }
                catch (Exception e) { t = "Der Schlüssel ließ sich nicht sicher speichern."; }
                rufen("vomZugang", JSONObject.quote(t));
            }).start();
        });
    }
    private void rufen(String fn, String arg) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window." + fn + " && " + fn + "(" + arg + ")", null); }); }

    private void melden(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }

    // Anmeldeseite im Browser des Handys, wenn möglich als Karte über der App. Nie in der eigenen WebView: Die App soll kein Passwort sehen können.
    private void seite(Uri u) {
        Bundle k = new Bundle(); k.putBinder("android.support.customtabs.extra.SESSION", null); Intent i = new Intent(Intent.ACTION_VIEW, u).putExtras(k).putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", grund);
        try { fremd = true; startActivity(i); } catch (ActivityNotFoundException e) { gpt.abbrechen(); rufen("vomChatGpt", JSONObject.quote("Auf diesem Handy fehlt ein Browser für die Anmeldung.")); }
    }
    private void nachVorn() { try { startActivity(new Intent(this, Start.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (RuntimeException e) { /* dann tippt der Mensch auf den Knopf im Browser */ } }

    // Text aus dem Teilen-Menü anderer Apps
    private void annehmen(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        if (i.getType() != null && i.getType().startsWith("image/")) { @SuppressWarnings("deprecation") Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null && "content".equals(u.getScheme()) && !"click.henrik.pixelantwort.bilder".equals(u.getAuthority())) fotoWartend = u; }
        else { wartend = i.getStringExtra(Intent.EXTRA_TEXT); gesprochen = false; }
        i.setAction(Intent.ACTION_MAIN);
        abgeben();
    }
    private void abgeben() {
        if (geladen && fotoWartend != null) { Uri u = fotoWartend; fotoWartend = null; fotoLesen(u); }
        if (!geladen || wartend == null) return;
        web.evaluateJavascript("window.vonAussen && vonAussen(" + JSONObject.quote(wartend) + "," + gesprochen + ")", null);
        wartend = null;
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); annehmen(i); }

    @Override protected void onActivityResult(int nr, int ok, Intent d) {
        super.onActivityResult(nr, ok, d);
        if (nr == GALERIE && ok == RESULT_OK && d != null && d.getData() != null) { fotoLesen(d.getData()); return; }
        if (nr == KAMERA && ok == RESULT_OK) { fotoLesen(FOTO); return; }
        if (nr != SPRACHE || ok != RESULT_OK || d == null) return;
        ArrayList<String> t = d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (t != null && !t.isEmpty()) { wartend = t.get(0); gesprochen = true; abgeben(); }
    }

    private static final Uri FOTO = Uri.parse("content://click.henrik.pixelantwort.bilder/foto.jpg");
    // Das Foto wird verkleinert und neu gespeichert: richtig gedreht und ohne Ort und Uhrzeit aus der Kamera
    private void fotoLesen(Uri u) {
        new Thread(() -> {
            try {
                android.graphics.Bitmap b = android.graphics.ImageDecoder.decodeBitmap(android.graphics.ImageDecoder.createSource(getContentResolver(), u), (dec, info, s) -> {
                    int w = info.getSize().getWidth(), h = info.getSize().getHeight(); float f = Math.min(1f, 1280f / Math.max(w, h)); dec.setTargetSize(Math.max(1, Math.round(w * f)), Math.max(1, Math.round(h * f))); dec.setAllocator(android.graphics.ImageDecoder.ALLOCATOR_SOFTWARE);
                });
                java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); b.compress(android.graphics.Bitmap.CompressFormat.JPEG, 84, o); new File(new File(getCacheDir(), "bilder"), "foto.jpg").delete();
                rufen("vomFoto", JSONObject.quote("data:image/jpeg;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP)));
            } catch (Exception | OutOfMemoryError e) { runOnUiThread(() -> melden("Das Bild ließ sich nicht öffnen")); }
        }).start();
    }
    private void datenTeilen(File f, String typ, String text) {
        Uri u = Uri.parse("content://click.henrik.pixelantwort.bilder/" + f.getName());
        Intent i = new Intent(Intent.ACTION_SEND).setType(typ).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri(text, u));
        fremd = true; startActivity(Intent.createChooser(i, text));
    }
    private File ablage() { File o = new File(getCacheDir(), "bilder"); o.mkdirs(); File[] alt = o.listFiles(); if (alt != null) for (File f : alt) if (System.currentTimeMillis() - f.lastModified() > 3600_000) f.delete(); return o; }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.zurueckGehen ? zurueckGehen() : false", r -> { if (!"true".equals(r)) finish(); });
    }
    @Override protected void onStart() {
        super.onStart(); offen = true; fremd = false; rahmen.removeCallbacks(still);
        if (geladen) Update.suchen(getApplicationContext(), false);
        if (willInstallieren) { willInstallieren = false; if (getPackageManager().canRequestPackageInstalls()) Update.installieren(getApplicationContext()); }
    }
    @Override protected void onStop() { super.onStop(); offen = false; rahmen.postDelayed(still, 2500); }
    @Override protected void onPause() { super.onPause(); if (stimme != null) stimme.stopp(); web.onPause(); }
    /** Große Schrift aus den Android-Einstellungen gilt auch hier, höchstens 1,3-fach: darüber passt die Antwort nicht mehr neben das Bild. */
    private void schrift() { web.getSettings().setTextZoom(Math.round(100 * Math.max(1f, Math.min(1.3f, getResources().getConfiguration().fontScale)))); }
    @Override public void onConfigurationChanged(android.content.res.Configuration c) { super.onConfigurationChanged(c); if (web != null) schrift(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { if (stimme != null) { stimme.schliessen(); stimme = null; } Update.zeigen(null); for (Leitung l : leitungen.values()) l.stopp(); rahmen.removeView(web); web.destroy(); super.onDestroy(); }

    private Stimme stimme;

    private class Bruecke {
        @JavascriptInterface public String version() { return Update.name(Start.this); }
        // Kurze Impulse als Antwort auf den Finger. Geräte ohne feinen Motor bekommen die einfachen Muster von Android.
        // Erzählstimme, siehe Stimme.java
        @JavascriptInterface public void sprich(String text, String sprache) { runOnUiThread(() -> { if (stimme != null) stimme.sprich(text, sprache); }); }
        @JavascriptInterface public void sprichStopp() { runOnUiThread(() -> { if (stimme != null) stimme.stopp(); }); }
        @JavascriptInterface public void stimmen() { runOnUiThread(() -> { if (stimme != null) stimme.auflisten(j -> rufen("vomStimmen", j)); }); }
        @JavascriptInterface public void stimmeWaehlen(String id) { runOnUiThread(() -> { if (stimme != null) stimme.waehlen(id); }); }
        // Steht das Handy auf stumm oder Vibration, bleibt auch die App still
        @JavascriptInterface public boolean leise() { android.media.AudioManager m = (android.media.AudioManager) getSystemService(AUDIO_SERVICE); return m != null && m.getRingerMode() != android.media.AudioManager.RINGER_MODE_NORMAL; }
        @JavascriptInterface public void fuehlen(String art) {
            android.os.Vibrator m = Build.VERSION.SDK_INT >= 31 ? ((android.os.VibratorManager) getSystemService(VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator() : (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (m == null || !m.hasVibrator()) return; android.os.VibrationEffect e;
            if ("puls".equals(art)) e = m.hasAmplitudeControl() ? android.os.VibrationEffect.createWaveform(new long[] {0, 34, 90, 22}, new int[] {0, 190, 0, 95}, -1) : android.os.VibrationEffect.createPredefined(android.os.VibrationEffect.EFFECT_DOUBLE_CLICK);
            else e = android.os.VibrationEffect.createPredefined("tick".equals(art) ? android.os.VibrationEffect.EFFECT_TICK : "rast".equals(art) ? android.os.VibrationEffect.EFFECT_HEAVY_CLICK : android.os.VibrationEffect.EFFECT_CLICK);
            m.vibrate(e);
        }
        @JavascriptInterface public void updateSuchen() { Update.suchen(getApplicationContext(), true); }
        @JavascriptInterface public void updateInstallieren() {
            runOnUiThread(() -> {
                if (getPackageManager().canRequestPackageInstalls()) { Update.installieren(getApplicationContext()); return; }
                willInstallieren = true; fremd = true; melden("Erlaube hier einmal Updates für BitDraw");
                startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            });
        }
        @JavascriptInterface public boolean schluesselDa() { return zugang.da(); }
        @JavascriptInterface public String schluesselEnde() { return zugang.ende(); }
        @JavascriptInterface public void schluesselFragen() { runOnUiThread(Start.this::schluesselFragen); }
        @JavascriptInterface public void schluesselWeg() { zugang.weg(); rufen("vomZugang", JSONObject.quote("Der Schlüssel ist von diesem Handy gelöscht.")); }
        @JavascriptInterface public void kiStart(int id, String koerper, boolean ersatz) {
            Leitung l = new Leitung(zugang.lesen(), koerper, ersatz, e -> runOnUiThread(() -> web.evaluateJavascript("KI.ereignis(" + id + ",JSON.parse(" + JSONObject.quote(e) + "))", null)), () -> leitungen.remove(id));
            leitungen.put(id, l); new Thread(l).start();
        }
        // ---------- ChatGPT mit dem eigenen Abo, siehe ChatGpt.java ----------
        @JavascriptInterface public boolean gptDa() { return gpt.da(); }
        @JavascriptInterface public String gptKonto() { return gpt.konto(); }
        @JavascriptInterface public void gptAnmelden() { gpt.anmelden(u -> runOnUiThread(() -> seite(u)), t -> { runOnUiThread(Start.this::nachVorn); rufen("vomChatGpt", JSONObject.quote(t)); if (t.isEmpty()) gptListe(); }); }
        @JavascriptInterface public void gptAbmelden() { new Thread(() -> { boolean gut = gpt.abmelden(); rufen("vomChatGpt", JSONObject.quote(gut ? "Du bist von ChatGPT abgemeldet." : "Auf diesem Handy bist du abgemeldet. OpenAI war gerade nicht erreichbar. Trenne BitDraw zur Sicherheit auch in den ChatGPT-Einstellungen.")); }).start(); }
        @JavascriptInterface public void gptListe() { new Thread(() -> { try { rufen("vomModelle", gpt.modelle()); } catch (IOException e) { /* die alte Liste gilt weiter */ } }).start(); }
        @JavascriptInterface public void gptStart(int id, String koerper) {
            Leitung l = new Leitung(gpt, koerper, e -> runOnUiThread(() -> { if (web != null) web.evaluateJavascript("KI.ereignis(" + id + ",JSON.parse(" + JSONObject.quote(e) + "))", null); }), () -> leitungen.remove(id));
            leitungen.put(id, l); new Thread(l).start();
        }
        @JavascriptInterface public void kiStopp(int id) { Leitung l = leitungen.remove(id); if (l != null) l.stopp(); }
        @JavascriptInterface public void farbe(String hex, boolean hell) {
            runOnUiThread(() -> {
                // gleich langsam wie die Seite, sonst springt die Statusleiste voraus
                if (blende != null) blende.cancel();
                blende = android.animation.ValueAnimator.ofArgb(grund, Color.parseColor(hex)); blende.setDuration(1100);
                blende.addUpdateListener(a -> { grund = (int) a.getAnimatedValue(); rahmen.setBackgroundColor(grund); }); blende.start();
                if (Build.VERSION.SDK_INT >= 30) {
                    int l = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    getWindow().getInsetsController().setSystemBarsAppearance(hell ? l : 0, l);
                }
            });
        }
        @JavascriptInterface public void sprechen() {
            runOnUiThread(() -> {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE");
                i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Deine Frage");
                try { fremd = true; startActivityForResult(i, SPRACHE); } catch (ActivityNotFoundException e) { melden("Auf diesem Handy ist keine Spracheingabe eingerichtet"); }
            });
        }
        @JavascriptInterface public void teilen(String daten, String text) {
            runOnUiThread(() -> {
                try {
                    File f = new File(ablage(), "pixel-antwort-" + System.currentTimeMillis() + ".png");
                    try (FileOutputStream a = new FileOutputStream(f)) { a.write(Base64.decode(daten.substring(daten.indexOf(',') + 1), Base64.DEFAULT)); }
                    datenTeilen(f, "image/png", text);
                } catch (IOException e) { melden("Das Bild ließ sich nicht erstellen"); }
            });
        }
        @JavascriptInterface public void teilenNur(String inhalt, String titel) {
            runOnUiThread(() -> { fremd = true; startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, titel).putExtra(Intent.EXTRA_TEXT, inhalt), titel)); });
        }
        @JavascriptInterface public void teilenDatei(String b64, String endung, String titel) {
            if (!"pdf".equals(endung)) return;
            runOnUiThread(() -> {
                try {
                    File f = new File(ablage(), "bitdraw-" + System.currentTimeMillis() + ".pdf");
                    try (FileOutputStream a = new FileOutputStream(f)) { a.write(Base64.decode(b64, Base64.DEFAULT)); }
                    datenTeilen(f, "application/pdf", titel);
                } catch (IOException | IllegalArgumentException e) { melden("Das Blatt ließ sich nicht erstellen"); }
            });
        }
        @JavascriptInterface public void teilenText(String link, String text) {
            runOnUiThread(() -> { fremd = true; startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, text).putExtra(Intent.EXTRA_TEXT, text + "\n" + link), text)); });
        }
        @JavascriptInterface public synchronized int teilenAnfang() { int n = ++paketNr; pakete.put(n, new File(ablage(), "pixel-antwort-" + System.currentTimeMillis() + ".mp4")); return n; }
        @JavascriptInterface public void teilenStueck(int nr, String b64) {
            File f = pakete.get(nr); if (f == null || f.length() > 80_000_000) return;
            try (FileOutputStream a = new FileOutputStream(f, true)) { a.write(Base64.decode(b64, Base64.DEFAULT)); } catch (IOException e) { pakete.remove(nr); }
        }
        @JavascriptInterface public void teilenFertig(int nr, String art, String text) { File f = pakete.remove(nr); runOnUiThread(() -> { if (f == null) melden("Der Clip ließ sich nicht speichern"); else datenTeilen(f, "video/mp4", text); }); }
        @JavascriptInterface public void foto(String art) {
            runOnUiThread(() -> {
                try {
                    fremd = true;
                    if ("kamera".equals(art)) { ablage(); Intent i = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).putExtra(android.provider.MediaStore.EXTRA_OUTPUT, FOTO).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", FOTO)); startActivityForResult(i, KAMERA); }
                    else startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), GALERIE);
                } catch (ActivityNotFoundException e) { melden("Dafür ist keine App eingerichtet"); }
            });
        }
    }
}
