package click.henrik.pixelantwort;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Gibt genau die Bilder frei, die über „Teilen“ verschickt werden. Nur lesen, nur mit erteilter Erlaubnis. */
public class Bilder extends ContentProvider {
    private File datei(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment();
        if (n == null || !n.matches("pixel-antwort-[0-9]+\\.png")) throw new FileNotFoundException();
        return new File(new File(getContext().getCacheDir(), "bilder"), n);
    }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/png"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String m) throws FileNotFoundException { return ParcelFileDescriptor.open(datei(u), ParcelFileDescriptor.MODE_READ_ONLY); }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        try {
            File f = datei(u); String[] sp = p != null ? p : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
            MatrixCursor c = new MatrixCursor(sp); Object[] w = new Object[sp.length];
            for (int i = 0; i < sp.length; i++) w[i] = OpenableColumns.DISPLAY_NAME.equals(sp[i]) ? f.getName() : OpenableColumns.SIZE.equals(sp[i]) ? (Object) f.length() : null;
            c.addRow(w); return c;
        } catch (FileNotFoundException e) { return null; }
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
