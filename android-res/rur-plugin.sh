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
  sed -i 's#</manifest>#    <queries>\n        <package android:name="com.instagram.android" />\n    </queries>\n</manifest>#' app/src/main/AndroidManifest.xml
# il FileProvider di Capacitor deve poter condividere la cache
grep -q 'cache-path' app/src/main/res/xml/file_paths.xml || \
  sed -i 's#</paths>#    <cache-path name="rur_cache" path="." />\n</paths>#' app/src/main/res/xml/file_paths.xml
echo "Plugin RurInsta aggiunto a $PKG"
