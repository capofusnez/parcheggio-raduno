#!/bin/bash
# © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE.
# Aggiunge il plugin RurInsta al progetto Android creato da Capacitor.
# Uso (dalla cartella build/android): bash ../../android-res/rur-plugin.sh it.capofusnez.xxx
set -e
PKG="$1"
DIR="app/src/main/java/$(echo "$PKG" | tr . /)"
mkdir -p "$DIR"
sed "s/^package PACCHETTO;/package $PKG;/" ../../android-res/RurInstaPlugin.java > "$DIR/RurInstaPlugin.java"
cat > "$DIR/MainActivity.java" <<JAVA
package $PKG;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RurInstaPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
JAVA
# Instagram deve essere "visibile" all'app (Android 11+)
grep -q 'com.instagram.android' app/src/main/AndroidManifest.xml || \
  sed -i 's#</manifest>#    <queries>\n        <package android:name="com.instagram.android" />\n        <intent>\n            <action android:name="android.intent.action.VIEW" />\n            <category android:name="android.intent.category.BROWSABLE" />\n            <data android:scheme="https" />\n        </intent>\n    </queries>\n</manifest>#' app/src/main/AndroidManifest.xml
# Firebase: usa la nostra iconcina (ic_stat_rur) e il rosso per le notifiche push, invece del logo a colori (che diventa un quadrato)
grep -q 'default_notification_icon' app/src/main/AndroidManifest.xml || \
  sed -i 's#</application>#    <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_rur" />\n    <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/rur_rosso" />\n</application>#' app/src/main/AndroidManifest.xml
mkdir -p app/src/main/res/values
grep -q 'rur_rosso' app/src/main/res/values/colors.xml 2>/dev/null || \
  printf '%s\n' '<?xml version="1.0" encoding="utf-8"?>' '<resources>' '    <color name="rur_rosso">#E3262F</color>' '</resources>' > app/src/main/res/values/rur_colors.xml
# il FileProvider di Capacitor deve poter condividere la cache
grep -q 'cache-path' app/src/main/res/xml/file_paths.xml || \
  sed -i 's#</paths>#    <cache-path name="rur_cache" path="." />\n</paths>#' app/src/main/res/xml/file_paths.xml
# librerie per l'accesso con Google (Credential Manager)
grep -q 'androidx.credentials' app/build.gradle || \
  sed -i '0,/^dependencies {/s//dependencies {\n    implementation "androidx.credentials:credentials:1.3.0"\n    implementation "androidx.credentials:credentials-play-services-auth:1.3.0"\n    implementation "com.google.android.libraries.identity.googleid:googleid:1.1.1"/' app/build.gradle
# notifiche push: il file di Firebase arriva dai Secrets (GOOGLE_SERVICES_JSON)
if [ -n "$GOOGLE_SERVICES_JSON" ]; then printf '%s' "$GOOGLE_SERVICES_JSON" > app/google-services.json; echo "google-services.json OK"; else echo "::warning::Manca il Secret GOOGLE_SERVICES_JSON: niente notifiche push"; fi
echo "Plugin RurInsta aggiunto a $PKG"
