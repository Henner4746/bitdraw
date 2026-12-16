#!/bin/bash
# Baut die App ohne Gradle:  bash android/bauen.sh [versionsnummer]     Ergebnis: ausgabe/pixel-antwort.apk
#
# Braucht ein JDK ab 17, zip, openssl und das Android-SDK mit Plattform 36 und Build-Tools 36.
#   ANDROID_HOME   Ordner des Android-SDK
#   SCHLUESSEL     Ordner für den Signierschlüssel (Standard: android/schluessel, wird beim ersten Mal angelegt)
#   UPDATE_URL     https-Ordner mit version.json, aus dem die App Updates holt (leer: die App sucht keine Updates)
#   ZEIG_URL       https-Adresse der Seite für geteilte Links und der seltenen 3D-Formen (leer: beides gibt es dann nicht)
# Den Signierschlüssel gut aufheben: Ohne ihn lässt sich eine installierte App nicht mehr aktualisieren.
set -euo pipefail
cd "$(dirname "$0")"

VERSION="${1:-19}"
SDK="${ANDROID_HOME:?Bitte ANDROID_HOME auf den Ordner des Android-SDK setzen}"
BT=$(ls -d "$SDK"/build-tools/36* | tail -1)
JAR="$SDK/platforms/android-36/android.jar"
SCHLUESSEL="${SCHLUESSEL:-$PWD/schluessel}"
KS="$SCHLUESSEL/pixel-antwort.jks"
PW="$SCHLUESSEL/passwort.txt"
URL="${UPDATE_URL:-}"; ZEIG="${ZEIG_URL:-}"
for u in "$URL" "$ZEIG"; do [ -z "$u" ] || [[ "$u" =~ ^https://[A-Za-z0-9./_-]+$ ]] || { echo "UPDATE_URL und ZEIG_URL müssen mit https:// beginnen." >&2; exit 2; }; done

if [ ! -f "$KS" ]; then
  mkdir -p "$SCHLUESSEL"; chmod 700 "$SCHLUESSEL"
  (umask 077; openssl rand -hex 20 > "$PW")
  keytool -genkeypair -keystore "$KS" -storepass:file "$PW" -alias app -keyalg RSA -keysize 4096 -validity 20000 -dname "CN=BitDraw"
fi

rm -rf build
mkdir -p build/assets build/gen build/klassen build/src ../ausgabe
cp -r src/. build/src/
cp -r ../app/. build/assets/
sed -i "s#window.FORMEN_ORT = \"\"#window.FORMEN_ORT = \"${ZEIG:+${ZEIG%/}/}\"#" build/assets/formen.js
sed -i "s#@UPDATE_URL@#${URL:+${URL%/}/}#" build/src/click/henrik/pixelantwort/Update.java

"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/roh.apk -I "$JAR" --manifest AndroidManifest.xml --java build/gen -A build/assets \
  --version-code "$VERSION" --version-name "0.$VERSION" build/res.zip
javac -nowarn --release 11 -classpath "$JAR" -d build/klassen $(find build/src build/gen -name '*.java')
"$BT/d8" --release --min-api 29 --lib "$JAR" --output build $(find build/klassen -name '*.class')
(cd build && zip -q roh.apk classes.dex)
"$BT/zipalign" -f 4 build/roh.apk build/glatt.apk
"$BT/apksigner" sign --ks "$KS" --ks-pass "file:$PW" --out ../ausgabe/pixel-antwort.apk build/glatt.apk
"$BT/apksigner" verify ../ausgabe/pixel-antwort.apk
ls -la ../ausgabe/pixel-antwort.apk
