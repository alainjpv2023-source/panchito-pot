# Upload signing for com.panchito.pot

Use a dedicated Pot upload key, separate from Slide. If Play already has an upload key for this app, use that exact key. Never replace it casually. The package name is fixed after first upload.

## Create once on a trusted machine

With JDK 21, work outside any Git checkout. Let keytool prompt privately for the passwords and identity. Use unique strong passwords saved in a password manager.

    umask 077
    mkdir -p "$HOME/private-pot"
    cd "$HOME/private-pot"
    keytool -genkeypair -v -keystore pot-upload.jks -storetype JKS -alias pot-upload -keyalg RSA -keysize 4096 -validity 10000
    keytool -list -v -keystore pot-upload.jks -alias pot-upload
    openssl base64 -A -in pot-upload.jks -out pot-upload.b64

Record the SHA-256 certificate fingerprint and alias. Keep an encrypted offline copy and a separate encrypted backup in a private, access-restricted Drive folder with MFA. Keep passwords separate from Drive. Test restoration by comparing fingerprints. Base64 is sensitive and is not encryption. Remove the temporary encoded file after configuring GitHub.

## Configure GitHub Actions

In the Pot repository’s Actions secrets, set these exact names through the secure settings UI.

| Name | Contents |
|---|---|
| ANDROID_KEYSTORE_BASE64 | Single-line contents of pot-upload.b64 |
| ANDROID_KEYSTORE_PASSWORD | JKS store password |
| ANDROID_KEY_ALIAS | pot-upload or existing alias |
| ANDROID_KEY_PASSWORD | Private key password |

Never paste values into issues, pull requests, shell history, logs or commits. Run **Signed Pot Android bundle** from Actions on reviewed code after the workflow reaches the default branch. The job tests the game, builds assets, decodes the upload file into runner temporary storage, signs via Gradle, verifies with jarsigner and uploads only the AAB for 14 days. Missing inputs stop the job. No automatic release or Play upload occurs.

## Verify and distribute

For local debug builds, install JDK 21, Android platform 36 and build tools 35.0.0. Set ANDROID_HOME, run npm run build from the root, then run ./gradlew :app:assembleDebug from adapters/android. Without UPLOAD_FILE the local release build is unsigned. For a local signed build supply UPLOAD_FILE (absolute path), STORE_PASSWORD, KEY_ALIAS and KEY_PASSWORD through a private environment and run ./gradlew :app:bundleRelease.

Download the signed artifact, run jarsigner -verify -verbose -certs and keytool -printcert -jarfile on the AAB, and compare the fingerprint to the upload key. Use Google Play App Signing. Test on an internal track before closed testing. For subsequent releases increment versionCode and update versionName in app/build.gradle. If the key is lost, use Play Console’s upload key reset process.
