package click.henrik.pixelantwort;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONObject;

/** Erzählstimme: die von Android, am liebsten die von Google. Von allein nur Stimmen, die auf dem Handy rechnen. Die besseren aus dem Netz nur, wenn der Mensch sie wählt, denn dann geht der vorgelesene Text an Google. */
class Stimme {
    static final String GOOGLE = "com.google.android.tts";
    private final Context k; private final Runnable fertig; private final Handler haupt = new Handler(Looper.getMainLooper()); private final SharedPreferences merk;
    private TextToSpeech t; private String motor; private boolean bereit; private Runnable wartet; private volatile int satz; private volatile boolean ausNetz; private String text, sprache;

    /** fertig wird gerufen, wenn ein Satz zu Ende ist oder gar nicht gesprochen werden kann */
    Stimme(Context k, Runnable fertig) { this.k = k.getApplicationContext(); this.fertig = fertig; merk = this.k.getSharedPreferences("stimme", Context.MODE_PRIVATE); }

    private static String wunschMotor(String wahl, TextToSpeech ich, Context k) {
        if (!wahl.isEmpty()) return wahl.substring(0, wahl.indexOf('|'));
        try { k.getPackageManager().getPackageInfo(GOOGLE, 0); return GOOGLE; } catch (Exception e) { return null; }   // sonst der eingestellte Sprecher
    }
    private String wahl() { String w = merk.getString("wahl", ""); return w.indexOf('|') > 0 ? w : ""; }
    void waehlen(String id) { merk.edit().putString("wahl", id == null ? "" : id).apply(); stopp(); schliessen(); }

    void sprich(String text, String sprache) {
        int nr = ++satz; this.text = text; this.sprache = sprache; Runnable los = () -> { if (nr == satz) reden(text, sprache, nr, true); };
        if (t != null && bereit) { los.run(); return; }
        wartet = los; if (t == null) oeffnen(wunschMotor(wahl(), t, k), true);
    }
    private void oeffnen(String m, boolean nochmal) {
        motor = m; bereit = false; final TextToSpeech[] ich = new TextToSpeech[1];
        ich[0] = t = new TextToSpeech(k, ok -> haupt.post(() -> {
            if (t != ich[0]) return;
            if (ok != TextToSpeech.SUCCESS) { schliessen(); if (nochmal && m != null) { oeffnen(null, false); return; } wartet = null; fertig.run(); return; }
            bereit = true; t.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            t.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { if (id.equals("s" + satz)) haupt.post(fertig); }
                @Override public void onError(String id) { if (!id.equals("s" + satz)) return; int nr = satz; if (ausNetz) haupt.post(() -> { if (t != null && bereit && nr == satz) reden(Stimme.this.text, Stimme.this.sprache, ++satz, false); }); else haupt.post(fertig); }
            });
            if (wartet != null) { Runnable r = wartet; wartet = null; r.run(); }
        }), m);
    }
    private void reden(String text, String sprache, int nr, boolean netz) {
        Locale l = Locale.forLanguageTag(sprache); int da = t.setLanguage(l);
        if (da == TextToSpeech.LANG_MISSING_DATA || da == TextToSpeech.LANG_NOT_SUPPORTED) { fertig.run(); return; }
        Voice v = beste(t, l, wahl(), netz); if (v != null) t.setVoice(v); ausNetz = v != null && v.isNetworkConnectionRequired();
        t.setSpeechRate(1f); t.setPitch(1f);
        if (t.speak(text.length() > 1200 ? text.substring(0, 1200) : text, TextToSpeech.QUEUE_FLUSH, new Bundle(), "s" + nr) != TextToSpeech.SUCCESS) { schliessen(); fertig.run(); }
    }
    void stopp() { wartet = null; satz++; if (t != null && bereit) t.stop(); }
    void schliessen() { if (t != null) { TextToSpeech alt = t; t = null; bereit = false; alt.shutdown(); } }

    /** Stimmen dieser Sprache, die sofort gehen, auf Wunsch auch die aus dem Netz. Googles Name mit „-language“ ist nur die Standardstimme unter zweitem Namen. */
    static List<Voice> brauchbar(TextToSpeech t, Locale l, boolean netz) {
        List<Voice> L = new ArrayList<>(); Set<Voice> alle; try { alle = t.getVoices(); } catch (Exception e) { return L; } if (alle == null) return L;
        for (Voice v : alle) if (v != null && l.getLanguage().equals(Locale.forLanguageTag(v.getLocale().toLanguageTag()).getLanguage()) && (netz || !v.isNetworkConnectionRequired()) && !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) && !v.getName().endsWith("-language")) L.add(v);
        L.sort((a, b) -> { int x = Boolean.compare(b.getLocale().getCountry().equals(l.getCountry()), a.getLocale().getCountry().equals(l.getCountry())); if (x == 0) x = b.getQuality() - a.getQuality(); return x != 0 ? x : a.getName().compareTo(b.getName()); });
        return L;
    }
    private Voice beste(TextToSpeech t, Locale l, String wahl, boolean netz) {
        String n = wahl.startsWith(motor + "|") ? wahl.substring(wahl.indexOf('|') + 1) : "", ort = n.replace("-network", "-local"); Voice zuhause = null;
        for (Voice v : brauchbar(t, l, netz)) { if (v.getName().equals(n)) return v; if (v.getName().equals(ort)) zuhause = v; }   // ohne Netz spricht dieselbe Stimme vom Gerät weiter
        List<Voice> L = brauchbar(t, l, false); return zuhause != null ? zuhause : L.isEmpty() ? null : L.get(0);
    }

    /** Alle deutschen Stimmen aller Sprecher auf dem Handy, als JSON */
    void auflisten(Consumer<String> aus) {
        TextToSpeech frage = new TextToSpeech(k, null); List<String> M = new ArrayList<>(); for (TextToSpeech.EngineInfo e : frage.getEngines()) { if (GOOGLE.equals(e.name)) M.add(0, e.name); else M.add(e.name); } frage.shutdown();
        JSONArray L = new JSONArray(); naechster(M, L, aus);
    }
    private void naechster(List<String> M, JSONArray L, Consumer<String> aus) {
        if (M.isEmpty()) { JSONObject o = new JSONObject(); try { o.put("wahl", wahl()).put("stimmen", L); } catch (Exception e) { /* geht immer */ } aus.accept(o.toString()); return; }
        String m = M.remove(0); final TextToSpeech[] x = new TextToSpeech[1]; final boolean[] zu = {false};
        Runnable weiter = () -> { if (zu[0]) return; zu[0] = true; x[0].shutdown(); naechster(M, L, aus); };
        x[0] = new TextToSpeech(k, ok -> haupt.post(() -> {
            if (ok == TextToSpeech.SUCCESS && !zu[0]) for (Voice v : brauchbar(x[0], Locale.GERMANY, true)) try { L.put(new JSONObject().put("id", m + "|" + v.getName()).put("von", GOOGLE.equals(m) ? "Google" : m.contains("samsung") ? "Samsung" : "Handy").put("netz", v.isNetworkConnectionRequired())); } catch (Exception e) { /* eine Stimme weniger */ }
            weiter.run();
        }), m);
        haupt.postDelayed(weiter, 5000);
    }
}
