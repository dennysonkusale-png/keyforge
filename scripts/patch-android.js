#!/usr/bin/env node
/**
 * Applies KeyForge's build settings to the Capacitor-generated Android project.
 *
 * Why this exists: `npx cap add android` creates a project that signs with a
 * debug key generated fresh on every machine — so every build got a different
 * signature and Android refused to install one over the other. This appends a
 * signing config that always uses the key committed in signing/, so builds are
 * updates of each other.
 *
 * Gradle merges repeated `android { }` blocks, so appending is safer than
 * editing the generated file in place.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const gradlePath = path.join(root, 'android', 'app', 'build.gradle');

if (!fs.existsSync(gradlePath)) {
  console.error('android/app/build.gradle not found — run `npx cap add android` first.');
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const versionName = pkg.version;
const versionCode = Number(process.env.VERSION_CODE || '1');
if (!Number.isInteger(versionCode) || versionCode < 1) {
  console.error('VERSION_CODE must be a positive integer, got: ' + process.env.VERSION_CODE);
  process.exit(1);
}

const keystore = process.env.KEYFORGE_KEYSTORE || path.join(root, 'signing', 'keyforge.p12');
if (!fs.existsSync(keystore)) {
  console.error('Signing keystore not found: ' + keystore);
  console.error('A build without it would get a throwaway debug key and break in-place updates.');
  process.exit(1);
}

const existing = fs.readFileSync(gradlePath, 'utf8');
if (existing.includes('KeyForge: stable release signing')) {
  console.log('build.gradle already patched, skipping.');
  process.exit(0);
}

const block = `

// --- KeyForge: stable release signing (appended by scripts/patch-android.js) ---
android {
    defaultConfig {
        versionCode ${versionCode}
        versionName "${versionName}"
    }
    signingConfigs {
        release {
            storeFile file(System.getenv("KEYFORGE_KEYSTORE") ?: "../../signing/keyforge.p12")
            storePassword System.getenv("KEYFORGE_STORE_PASSWORD") ?: "keyforge"
            keyAlias System.getenv("KEYFORGE_KEY_ALIAS") ?: "keyforge"
            keyPassword System.getenv("KEYFORGE_KEY_PASSWORD") ?: "keyforge"
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
`;

fs.appendFileSync(gradlePath, block);
console.log('Patched build.gradle — versionCode ' + versionCode + ', versionName ' + versionName + ', signed with ' + path.relative(root, keystore));
