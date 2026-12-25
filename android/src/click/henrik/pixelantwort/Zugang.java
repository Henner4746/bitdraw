package click.henrik.pixelantwort;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Bewahrt ein Geheimnis auf (API-Schlüssel oder ChatGPT-Anmeldung): AES-GCM, das Geheimnis dazu liegt im Android-Schlüsselspeicher und verlässt das Gerät nie. */
class Zugang {
    private static final String ART = "AES/GCM/NoPadding";
    private final String NAME;
    private final SharedPreferences p;

    Zugang(Context c) { this(c, "zugang"); }
    Zugang(Context c, String name) { NAME = name; p = c.getSharedPreferences(NAME, Context.MODE_PRIVATE); }

    private SecretKey geheim() throws Exception {
        KeyStore s = KeyStore.getInstance("AndroidKeyStore"); s.load(null);
        if (s.containsAlias(NAME)) return (SecretKey) s.getKey(NAME, null);
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(NAME, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
        return g.generateKey();
    }
    boolean da() { return p.contains("wert"); }
    String ende() { return p.getString("ende", ""); }
    void weg() { p.edit().clear().apply(); }
    void setzen(String s) throws Exception {
        Cipher c = Cipher.getInstance(ART); c.init(Cipher.ENCRYPT_MODE, geheim());
        byte[] d = c.doFinal(s.getBytes(StandardCharsets.UTF_8));
        p.edit().putString("wert", Base64.encodeToString(d, Base64.NO_WRAP)).putString("iv", Base64.encodeToString(c.getIV(), Base64.NO_WRAP)).putString("ende", s.substring(s.length() - 4)).apply();
    }
    String lesen() {
        try {
            Cipher c = Cipher.getInstance(ART); c.init(Cipher.DECRYPT_MODE, geheim(), new GCMParameterSpec(128, Base64.decode(p.getString("iv", ""), Base64.NO_WRAP)));
            return new String(c.doFinal(Base64.decode(p.getString("wert", ""), Base64.NO_WRAP)), StandardCharsets.UTF_8);
        } catch (Exception e) { return ""; }
    }
}
