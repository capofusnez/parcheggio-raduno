/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
package PACCHETTO;

// Card "Mostra che ci sei": apre Instagram con l'immagine già dentro, oppure la salva nella galleria.
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "RurInsta")
public class RurInstaPlugin extends Plugin {

    // il testo lo ingrandisce la pagina (zoom di tutto il layout), non il WebView:
    // così con "caratteri grandi" del telefono non si rompono le impaginazioni
    @Override
    public void load() {
        getActivity().runOnUiThread(() -> {
            try { getBridge().getWebView().getSettings().setTextZoom(100); } catch (Exception e) { }
        });
    }

    // dimensione del testo impostata nel telefono (1 = normale, 1.3 = grande…)
    @PluginMethod
    public void scalaTesto(PluginCall call) {
        JSObject r = new JSObject();
        r.put("scala", getContext().getResources().getConfiguration().fontScale);
        call.resolve(r);
    }

    private byte[] dati(PluginCall call) {
        String b64 = call.getString("data", "");
        return Base64.decode(b64, Base64.DEFAULT);
    }

    private String nome(PluginCall call) {
        String n = call.getString("nome", "card-revvedup.jpg");
        return n.replaceAll("[^A-Za-z0-9._-]", "-");
    }

    @PluginMethod
    public void instagram(PluginCall call) {
        try {
            File f = new File(getContext().getCacheDir(), nome(call));
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(dati(call)); }
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("image/jpeg");
            i.putExtra(Intent.EXTRA_STREAM, u);
            i.setClipData(ClipData.newRawUri("card", u));
            i.setPackage("com.instagram.android");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("Instagram non installato", "NO_IG");
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()), "ERRORE");
        }
    }

    @PluginMethod
    public void salva(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) { call.reject("Android troppo vecchio", "VECCHIO"); return; }
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, nome(call));
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Revved Up Rebels");
            v.put(MediaStore.Images.Media.IS_PENDING, 1);
            Uri u = getContext().getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("galleria non disponibile");
            try (OutputStream o = getContext().getContentResolver().openOutputStream(u)) { o.write(dati(call)); }
            v.clear();
            v.put(MediaStore.Images.Media.IS_PENDING, 0);
            getContext().getContentResolver().update(u, v, null, null);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()), "ERRORE");
        }
    }

    // accesso con Google (facoltativo): restituisce l'ID token che il server verifica
    @PluginMethod
    public void apriBrowser(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("https://")) { call.reject("link non valido", "DATI"); return; }
        try {
            PackageManager pm = getContext().getPackageManager();
            ResolveInfo ri = pm.resolveActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/")), PackageManager.MATCH_DEFAULT_ONLY);
            String pkg = ri != null && ri.activityInfo != null ? ri.activityInfo.packageName : null;
            if (pkg == null || "android".equals(pkg)) pkg = "com.android.chrome";
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            i.setPackage(pkg);   // forza il browser: altrimenti il link del sito riaprirebbe l'app
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { getContext().startActivity(i); }
            catch (ActivityNotFoundException e) { i.setPackage(null); getContext().startActivity(i); }
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage()), "ERRORE"); }
    }

    @PluginMethod
    public void google(PluginCall call) {
        String cid = call.getString("clientId", "");
        if (cid.isEmpty()) { call.reject("manca clientId", "DATI"); return; }
        final boolean[] fatto = { false };
        // 1° tentativo: finestra "Accedi con Google" a schermo intero (più robusta); 2°: riquadro degli account dal basso
        metodo(call, cid, true, "", fatto);
    }

    // SHA-1 dei certificati con cui è firmata l'app installata (per confrontarli con i client OAuth su Google Cloud)
    private String firme() {
        try {
            StringBuilder sb = new StringBuilder(getContext().getPackageName()).append(" SHA-1:");
            android.content.pm.Signature[] sig;
            if (Build.VERSION.SDK_INT >= 28) {
                android.content.pm.SigningInfo si = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES).signingInfo;
                sig = si.hasMultipleSigners() ? si.getApkContentsSigners() : si.getSigningCertificateHistory();
            } else {
                sig = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNATURES).signatures;
            }
            java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-1");
            for (android.content.pm.Signature x : sig) {
                byte[] d = md.digest(x.toByteArray()); StringBuilder h = new StringBuilder();
                for (int i = 0; i < d.length; i++) { if (i > 0) h.append(':'); h.append(String.format("%02X", d[i])); }
                sb.append(' ').append(h);
            }
            return sb.toString();
        } catch (Exception e) { return "firma ?: " + e.getMessage(); }
    }

    private GetCredentialRequest richiesta(String cid, boolean finestra) {
        if (finestra) return new GetCredentialRequest.Builder().addCredentialOption(new GetSignInWithGoogleOption.Builder(cid).build()).build();
        return new GetCredentialRequest.Builder().addCredentialOption(new GetGoogleIdOption.Builder()
            .setServerClientId(cid).setFilterByAuthorizedAccounts(false).setAutoSelectEnabled(false).build()).build();
    }

    // un tentativo con limite di 20 secondi: se Google non risponde, annullo e passo al prossimo (o mi arrendo con il dettaglio)
    private void metodo(final PluginCall call, final String cid, final boolean finestra, final String prima, final boolean[] fatto) {
        final String tag = finestra ? "B" : "A";
        final android.os.CancellationSignal stop = new android.os.CancellationSignal();
        final boolean[] chiuso = { false };
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        final Runnable dopo = new Runnable() { public void run() {
            if (chiuso[0] || fatto[0]) return; chiuso[0] = true;
            try { stop.cancel(); } catch (Exception e) {}
            prossimo(call, cid, finestra, prima + tag + ":nessuna risposta in 20 s", fatto);
        } };
        h.postDelayed(dopo, 20000);
        try {
            CredentialManager cm = CredentialManager.create(getContext());
            cm.getCredentialAsync(getActivity(), richiesta(cid, finestra), stop, ContextCompat.getMainExecutor(getContext()),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse r) {
                        if (chiuso[0] || fatto[0]) return; chiuso[0] = true; h.removeCallbacks(dopo);
                        Credential c = r.getCredential();
                        if (c instanceof CustomCredential && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                            try {
                                GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(((CustomCredential) c).getData());
                                JSObject o = new JSObject();
                                o.put("idToken", g.getIdToken());
                                o.put("nome", g.getDisplayName());
                                fatto[0] = true; call.resolve(o);
                            } catch (Exception e) { prossimo(call, cid, finestra, prima + tag + ":token " + e.getMessage(), fatto); }
                        } else prossimo(call, cid, finestra, prima + tag + ":credenziale " + c.getType(), fatto);
                    }
                    @Override
                    public void onError(GetCredentialException e) {
                        if (chiuso[0] || fatto[0]) return; chiuso[0] = true; h.removeCallbacks(dopo);
                        prossimo(call, cid, finestra, prima + tag + ":" + e.getClass().getSimpleName() + " [" + e.getType() + "] " + e.getMessage(), fatto);
                    }
                });
        } catch (Exception e) {
            if (chiuso[0]) return; chiuso[0] = true; h.removeCallbacks(dopo);
            prossimo(call, cid, finestra, prima + tag + ":" + e.getClass().getSimpleName() + " " + e.getMessage(), fatto);
        }
    }

    private void prossimo(PluginCall call, String cid, boolean eraFinestra, String finora, boolean[] fatto) {
        if (fatto[0]) return;
        if (eraFinestra) { metodo(call, cid, false, finora + " | ", fatto); return; }
        fatto[0] = true;
        call.reject(finora + " | " + firme(), "GOOGLE");
    }

}
