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
    private static final int SPRACHE = 7;
    private WebView web;
    private FrameLayout rahmen;
    private String wartend;
    private int grund;
    private android.animation.ValueAnimator blende;
    private boolean geladen;
    private Zugang zugang;
    static volatile boolean offen;
    private boolean fremd, willInstallieren;   // fremd: Teilen oder Sprache liegt gerade über der App
    private final Runnable still = this::stillInstallieren;
    private final Map<Integer, Leitung> leitungen = new ConcurrentHashMap<>();

    @Override protected void onCreate(Bundle alt) {
        super.onCreate(alt);
        zugang = new Zugang(this);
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
        s.setTextZoom(100);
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
        String typ = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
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

    // Text aus dem Teilen-Menü anderer Apps
    private void annehmen(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        wartend = i.getStringExtra(Intent.EXTRA_TEXT);
        i.setAction(Intent.ACTION_MAIN);
        abgeben();
    }
    private void abgeben() {
        if (!geladen || wartend == null) return;
        web.evaluateJavascript("window.vonAussen && vonAussen(" + JSONObject.quote(wartend) + ")", null);
        wartend = null;
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); annehmen(i); }

    @Override protected void onActivityResult(int nr, int ok, Intent d) {
        super.onActivityResult(nr, ok, d);
        if (nr != SPRACHE || ok != RESULT_OK || d == null) return;
        ArrayList<String> t = d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (t != null && !t.isEmpty()) { wartend = t.get(0); abgeben(); }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.zurueckGehen ? zurueckGehen() : false", r -> { if (!"true".equals(r)) finish(); });
    }
    @Override protected void onStart() {
        super.onStart(); offen = true; fremd = false; rahmen.removeCallbacks(still);
        if (geladen) Update.suchen(getApplicationContext(), false);
        if (willInstallieren) { willInstallieren = false; if (getPackageManager().canRequestPackageInstalls()) Update.installieren(getApplicationContext()); }
    }
    @Override protected void onStop() { super.onStop(); offen = false; rahmen.postDelayed(still, 2500); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { Update.zeigen(null); for (Leitung l : leitungen.values()) l.stopp(); rahmen.removeView(web); web.destroy(); super.onDestroy(); }

    private class Bruecke {
        @JavascriptInterface public String version() { return Update.name(Start.this); }
        @JavascriptInterface public void updateSuchen() { Update.suchen(getApplicationContext(), true); }
        @JavascriptInterface public void updateInstallieren() {
            runOnUiThread(() -> {
                if (getPackageManager().canRequestPackageInstalls()) { Update.installieren(getApplicationContext()); return; }
                willInstallieren = true; fremd = true; melden("Erlaube hier einmal Updates für Pixel-Antwort");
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
                    File o = new File(getCacheDir(), "bilder"); o.mkdirs();
                    File[] alt = o.listFiles(); if (alt != null) for (File f : alt) if (System.currentTimeMillis() - f.lastModified() > 3600_000) f.delete();
                    String name = "pixel-antwort-" + System.currentTimeMillis() + ".png";
                    try (FileOutputStream a = new FileOutputStream(new File(o, name))) { a.write(Base64.decode(daten.substring(daten.indexOf(',') + 1), Base64.DEFAULT)); }
                    Uri u = Uri.parse("content://click.henrik.pixelantwort.bilder/" + name);
                    Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    i.setClipData(ClipData.newRawUri(text, u));
                    fremd = true; startActivity(Intent.createChooser(i, text));
                } catch (IOException e) { melden("Das Bild ließ sich nicht erstellen"); }
            });
        }
    }
}
