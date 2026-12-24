# KeyForge — Secure Password Generator

A password generator that runs entirely on your device. One HTML file, no build step, no backend, no account — plus a native app shell for Android and iOS if you want it on your home screen.

**Live demo:** enable GitHub Pages on this repo (Settings → Pages → Branch: `main`, folder: `/ (root)`) and open `https://<user>.github.io/keyforge/`.

---

## What's in the repo

| Path | What it is |
|---|---|
| `index.html` | The whole app — markup, styles and logic in one standalone file. Double-click it and it works offline. |
| `manifest.webmanifest` | PWA manifest: name, icons, standalone display, colours. |
| `sw.js` | Service worker that caches the app shell so it opens offline after the first visit. |
| `icons/` | 192, 512, maskable 512 and Apple touch icons. |
| `capacitor.config.json` | Capacitor wrapper config for the Android and iOS builds. |
| `package.json` | Scripts for building `www/` and driving Capacitor. |
| `scripts/build-web.js` | Copies the web app into `www/`, the folder Capacitor syncs into the native projects. |
| `.github/workflows/android.yml` | CI job that builds the signed Android APK on every push and attaches it to the `v1.3.0` release. |
| `signing/` | The PKCS#12 key that signs every APK, plus its public certificate and notes. |
| `README.md` | This document. |

---

## 1. Run it

### On a computer

1. Save or clone the repo.
2. Double-click `index.html`. Done — it works offline, from `file://`.

Prefer a local server (recommended for clipboard and service worker):

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

### On a phone, as an app

Open the page in the phone's browser, then:

- **Android / Chrome:** menu → *Install app* (or *Add to Home screen*). The app installs with the KeyForge icon, opens full-screen without browser chrome, and works offline.
- **iOS / Safari:** Share → *Add to Home Screen*. Launches standalone with the app icon and status-bar styling.

An **Install app** link also appears in the footer whenever the browser offers an install prompt.

### As a real native app (Capacitor)

The web app is wrapped with [Capacitor](https://capacitorjs.com) so the same code can ship through the Play Store and the App Store. You need Node 18+, Android Studio (for Android) and Xcode on macOS (for iOS) — this repo only carries the configuration, not the generated native projects.

```bash
npm install

# Android
npm run cap:add:android     # first time only: creates android/
npm run cap:sync            # rebuild www/ and copy it into the native project
npm run cap:open:android    # opens Android Studio → Run / Build APK

# iOS (macOS + Xcode only)
npm run cap:add:ios
npm run cap:sync
npm run cap:open:ios        # opens Xcode → Run / Archive
```

`npm run build` on its own just refreshes `www/`; `npm run serve` serves it locally.

The wrapper adds no plugins and no network permissions — it loads `index.html` from the device's local bundle, so the app keeps working with the radio switched off.

### Ready-made Android APK

A signed APK is built by GitHub Actions on every push and attached to the release:

**https://github.com/dennysonkusale-png/keyforge/releases/latest** → `keyforge.apk` (~1.2 MB)

1. Download the APK on the phone.
2. Allow installs from this source when Android asks (Settings → Install unknown apps).
3. Open the file, install, launch **KeyForge** from the app drawer.

It asks for **no permissions** and works with no network at all.

### Updating the installed app

Builds are signed with the key committed in `signing/`, so a new APK installs straight over the previous one — no uninstall, no lost settings.

**One exception:** versions v1.1.0 and v1.2.0 were signed with a throwaway debug key generated fresh on each CI run, which is why Android refused to update them (`App not installed — package conflicts with an existing package`). If you have one of those installed, uninstall it once before installing a later build. Every build after that shares the same signature.

Check what you have:

```bash
keytool -printcert -jarfile keyforge.apk     # SHA-256 must be 99:54:8C:3D:…:CF:DD
```

Each build also sets `versionCode` from the CI run number, so Android always sees a newer version.

It is not a Play Store key — the password is public in `signing/README.md`, so only install APKs from this repository's releases. For a store build, generate a private key and keep it out of the repo (the script reads `KEYFORGE_KEYSTORE` and friends from the environment).

**Requirements for the web app:** Chrome/Edge 111+, Firefox 113+, Safari 16.2+ (it uses `color-mix()`, `:has()` and `<dialog>`, and degrades gracefully where those are missing). JavaScript on, and `crypto.getRandomValues()` available — if a browser lacks it, generation is disabled with a visible warning instead of falling back to weak randomness.

---

## 2. Interface

One layout, two presentations:

- **Desktop / large tablet (≥ 1000 px):** a two-column dashboard — password and options on the left, strength analysis and tools on the right.
- **Phone / small tablet (< 1000 px):** a native-style app shell — compact sticky app bar, one screen per tab, and a bottom tab bar with safe-area padding:
  - **Create** — password, strength meter, entropy, batch list
  - **Options** — mode, length, quantity, character sets, presets, advanced settings, and a *Generate with these settings* action
  - **Tools** — full strength analysis, compare, history, export, reminder
  - Appearance opens as a bottom sheet; the system/browser back gesture closes it.

Both presentations are the same DOM and the same JavaScript — only CSS and a three-line screen switcher differ.

---

## 3. What it does

**Generation modes**

- **Random** — uniform characters from the selected categories.
- **Pronounceable** — alternating consonant/vowel syllables, capitalised, with one digit and/or one symbol inserted when those categories are enabled.
- **Passphrase** — 3–10 words from a built-in list of 1,949 common English words (default 5), configurable separator, optional capitalisation and an optional 2-digit number.

**Options**

- Uppercase, lowercase, numbers and symbols in any combination, plus quick presets (letters only, letters + numbers, letters + numbers + symbols, numbers only).
- Editable special-character set (duplicates and whitespace removed automatically).
- Exclude ambiguous characters: `O 0 I l 1 | ` `.
- Exclude duplicate characters — no character may appear twice.
- Require at least one character from every selected category.
- Length 4–128 via slider, number field and presets (8, 12, 16, 20, 24, 32, 48, 64).
- 1–50 passwords per batch, each with its own copy and regenerate buttons; tap a row to feature it. On the main card, **Generate at once** gives one-tap sizes — 1, 5, 10, 25, 50.
- **No repeats, ever.** Every password generated in a session is held in memory and checked against, so no batch, row or regenerate can hand you a value you have already been given. When a settings combination runs out of new values (for example numbers only at 4 characters — 10,000 possibilities), the app says so instead of repeating one.
- Show/hide, copy, regenerate, reset.

**Analysis** — five levels (Very Weak → Very Strong) from estimated entropy, adjusted for repeated characters, sequential runs (`abc`, `321`), keyboard rows (`qwerty`), years, dictionary words, common passwords and predictable substitutions (`p@ssw0rd` → `password`). Shows entropy in bits, length, the categories present, and recommendations.

**Tools** — compare two passwords, session history (off by default), `.txt` export behind a plain-text warning, and a local expiry reminder.

**Appearance** — light, dark or system theme; 8 palettes; custom accent, background, text and button colours with a live WCAG contrast readout. The palette also updates the browser's `theme-color`, so the phone's status bar matches the app.

---

## 4. Security and privacy

### 4.1 Randomness

- Every random value comes from `crypto.getRandomValues()`. `Math.random()` appears nowhere in the code.
- Random integers use **rejection sampling**: values above the largest multiple of the range are discarded, so every character is exactly equally likely. No modulo bias.
- The character pool is de-duplicated, so no character is weighted twice.
- Batches are shuffled with a crypto-backed Fisher–Yates shuffle, so a required character is not stuck at a predictable position.
- A 256-word buffer is refilled from the CSPRNG rather than calling it once per character.

### 4.2 Data handling

| Data | Where it lives | Lifetime |
|---|---|---|
| Generated passwords | JavaScript memory in the page | Until you generate again, reset, or close/reload |
| Session history (opt-in) | JavaScript memory only | Same — never written to storage |
| Appearance preferences | `localStorage` key `keyforge.appearance` | Until you clear site data |
| Anything else | Nowhere | — |

- No passwords in `localStorage`, `sessionStorage`, IndexedDB or cookies.
- No passwords logged — the app contains no `console.*` calls at all.
- A `pagehide` handler clears passwords and history from memory when the page goes away.
- No `fetch`, `XMLHttpRequest`, `sendBeacon`, analytics or third-party scripts. The only network request the app ever makes is the service worker fetching its own files for the offline cache — same origin, no data.
- The service worker caches static files only; nothing is ever posted to it.

### 4.3 Clipboard

- Async Clipboard API, with a hidden `<textarea>` + `execCommand('copy')` fallback.
- Optional **clear clipboard after 30 seconds** (on by default). It only runs while the tab has focus, because browsers do not allow background clipboard writes.
- The clipboard is shared with every other app on the device. Clear it manually after pasting into a password manager.

### 4.4 Export

Never automatic. A click plus a confirmation dialog that states plainly that the `.txt` file holds plain-text passwords. Delete the file once the passwords are stored safely.

### 4.5 What this is not

- A password **generator**, not an encrypted vault or manager. It does not encrypt, store or sync anything.
- No password is "unbreakable". Entropy figures estimate guessing difficulty for an attacker who knows the generation method; they do not protect against phishing, malware, keyloggers or a compromised device.
- The analyser is a heuristic: it can miss unusual patterns and can be generous to a long-but-structured password.
- The native wrapper adds no permissions, but an installed app on a rooted or jailbroken device is still only as safe as that device.

### 4.6 If a vault is ever added

The original brief describes a future encrypted vault (AES-256-GCM via Web Crypto, PBKDF2 with a high iteration count or a memory-hard KDF, unique salt and IV per record, no master password stored, keys never in plaintext, sensitive data cleared on lock). None of that is implemented — the current build deliberately keeps zero persistence so there is nothing to encrypt. It must not be advertised as encrypted until it exists and has been reviewed.

---

## 5. Accessibility

- Every control is a native input with a visible label; icon-only buttons carry `aria-label`.
- The bottom tab bar uses `aria-current="page"`; the in-card tool tabs implement `role="tablist"` with arrow/Home/End navigation.
- Password changes are announced through a polite live region without reading the password aloud.
- Keyboard shortcuts: `Ctrl`/`Cmd` + `Enter` generates, `Ctrl`/`Cmd` + `Shift` + `C` copies.
- Visible focus rings, live WCAG contrast readout, and `prefers-reduced-motion` support.

---

## 6. Testing performed

Automated headless-Chromium suites — **154 assertions, all passing**:

**Core app (72)** — every character-set combination including custom symbols and uppercase-only; lengths 4/16/64/128 with clamping at both ends; all eight presets; 1–50 per batch; 50 × 128 generated in under a second with all outputs unique; ambiguous-character exclusion; unique-character mode; one-of-each at length 4; the impossible-combination error path (error toast, previous batch preserved); all three generation modes with custom separators, capitalisation and appended numbers; copy feedback; reveal/mask including batch rows; per-row regenerate; reset with confirmation; ratings for strong random output, `password123` (Very Weak), `abcdefgh1234` (Weak) and `p@ssw0rd` (Very Weak); compare tool; history opt-in; reminder; a real `.txt` download (warning line, 50 password rows, stamped filename); light/dark/system themes, all 8 palettes, custom colours; mobile viewport with touch taps, no horizontal overflow; zero console errors; nothing written to storage except the appearance key.

**Mobile shell and PWA (33)** — tab bar visible on phone and tablet, hidden on desktop; one screen at a time on phones; tab switching moves `aria-current`; generate from the Options tab returns to Create; bottom tab bar pinned above the safe area with content clearing it; dialogs render as bottom sheets flush to the viewport bottom; no horizontal overflow on any tab; manifest served with three icons, all icons reachable, `display: standalone`; service worker active with the app shell cached; `theme-color` meta present; desktop keeps both columns and all cards visible.

**Uniqueness (15)** — 200 passwords across 20 batches with no repeat; a 50-password batch from a 10,000-value space with no internal duplicates; the space driven to exhaustion with **10,000 distinct 4-digit values** and zero repeats, ending in the “only N different passwords exist” message while the previous batch stays on screen; 40 consecutive regenerations all different; no value from before a reset reappearing after it; 100 passphrases all different; the session counter rendering; nothing but appearance preferences in storage.

**Batch sizes (18)** — the 1 / 5 / 10 / 25 / 50 chips generate that many in one tap; 10 and 25 come out all different and 16 characters long; the pressed chip follows the Options slider and clears on a non-preset number; on a 390 px phone the chips are on the Create tab and produce 10 with no overflow.

---

## 7. Known limits

- Clipboard clearing after 30 seconds only fires while the tab has focus.
- The offline cache is per-browser and refreshes on the next visit after a version bump (`CACHE` in `sw.js`).
- The native projects (`android/`, `ios/`) are generated by Capacitor on your machine and are not committed; building them needs Android Studio and Xcode.
- `color-mix()` and `:has()` are required for a few cosmetic states; older browsers lose those hover/accent tints.
- No print stylesheet — the app is meant for the screen.

---

## License

MIT — see `LICENSE`.
