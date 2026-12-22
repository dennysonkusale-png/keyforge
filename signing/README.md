# Android signing key

`keyforge.p12` is the key that signs every KeyForge APK. It is committed on purpose, so that each CI build has the **same signature** as the last one and Android treats a new APK as an update of the installed app instead of rejecting it.

| Field | Value |
|---|---|
| File | `keyforge.p12` (PKCS#12) |
| Store password | `keyforge` |
| Key alias | `keyforge` |
| Key password | `keyforge` |
| Type | RSA 2048, self-signed, valid until 2056 |
| SHA-256 cert fingerprint | `99:54:8C:3D:A2:C6:EB:5B:35:E4:75:72:16:9C:D1:E5:89:4E:7D:45:47:FE:81:59:D5:71:AA:53:B3:69:CF:DD` |

`keyforge-cert.pem` is the matching public certificate, for verification:

```bash
apksigner verify --print-certs keyforge.apk
# or, without the Android SDK:
keytool -printcert -jarfile keyforge.apk
```

The fingerprint printed there must match the one above. If it ever changes, Android will again refuse to install over the previous build.

## What this key is and is not

- **Is:** a build key for sideloaded, personal-use APKs. Committing it is what makes in-place updates work without a secret store.
- **Is not:** a Play Store upload key. Because the password is public, anyone can produce an APK that Android will accept as an update to an installed KeyForge. That is the same trust level as any self-signed sideloaded app — only install APKs you got from this repository's releases.
- **If you ever publish to Google Play:** generate a private key, keep it out of the repo, and move it into a secret store (GitHub Actions secrets, Play App Signing). Replace `signing/keyforge.p12` and the defaults in `scripts/patch-android.js`.

## Overriding it

`scripts/patch-android.js` reads these environment variables if set, so CI can use a private key instead without touching the committed one:

```
KEYFORGE_KEYSTORE        path to the .p12 / .jks
KEYFORGE_STORE_PASSWORD
KEYFORGE_KEY_ALIAS
KEYFORGE_KEY_PASSWORD
```
