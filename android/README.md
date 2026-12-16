# Fuel Forward Android (native wrapper)

Uses the same HTML, JavaScript and styles as the web app, packaged offline in a native Android WebView. Health Connect requests only read permissions for steps, weight and body fat. Daily step totals use Health Connect's aggregation, not a sum of overlapping device records. Weight and body fat readings from the past 29 days are stored by measurement date, retaining the latest reading per day. The daily tracking display uses Health Connect readings only; manual entry is no longer offered. Existing local food, water and workout logs remain intact. Water entry uses 8, 12, 20 and 40 fl oz buttons. Body fat is a percentage, not a muscle mass measurement. Refresh occurs when the app opens, resumes and every minute while visible, not in the background.

## Build and test
- Java 17, Android SDK 36, Gradle 8.11.1.
- From the repository root run: `gradle -p android :app:assembleDebug`.
- The GitHub Actions Android workflow also builds a test APK. Its artifact must successfully complete before downloading it.
- The debug APK is for testing only. Build signing is not yet configured for stable upgrades or Play Store distribution. Export a backup before uninstalling or replacing a debug build.

## Transfer your existing records
1. In the browser app, Settings → About, updates & backups → Privacy and backups → Export all records.
2. Install the built Android APK from a trusted source. Do not remove the browser app yet.
3. In the installed app, use the same Settings area and Restore a backup. Confirm the transferred records before removing the original.
4. In Samsung Health, enable sharing steps and weight with Health Connect. In Fuel Forward, open Settings → Daily tracking & health sync → Connect Health Connect, and grant read access.
5. Verify totals against Health Connect/Samsung Health. Exact synchronization depends on source permissions and when the source last wrote its data.

No personal information is sent to GitHub or a server. The browser app and Android app have separate local storage. Backup files contain private records. Starting with native version 1.0.19, the app uses HTTPS to fetch public revision-pinned interface assets from this repository, while its embedded browser remains offline. The native wrapper keeps the appassets origin and local records. On cold launch it checks for a compatible update; in Settings, Check for updates applies available interface changes. Failed downloads leave the last complete interface in place. Native changes (including permissions) still require a new APK. The code is not yet verified on a physical device.

See Android developer documentation: https://developer.android.com/health-and-fitness/health-connect/get-started

Version 1.0.18 adds all 13 body composition fields, optional Health Connect reads for height, lean mass, body water mass, bone mass and BMR, calculated BMI and paired fat-free/body water estimates, local CSV import for recognized scale columns, and customizable reference colors. Missing measurements remain unavailable; vendor thresholds are not assumed. CSV formats vary and must be tested against real exports. No personal data is committed.

## Interface update compatibility
For web-only changes, update the shared assets and bump the visible web version and `native-web.json` webVersion when appropriate. Keep minimumNativeVersion at 19 unless changes require new native functionality; then bump it along with the APK versionCode. The updater fetches only a fixed allowlist of public files at the main branch's resolved commit, rejects incompatible versions, and stages the entire set before activation. No user records go to GitHub. This is a first implementation; device testing and stable APK signing are still required.

Web release 1.0.25 (December 8, 2026) requires native version 19 or newer and does not require a new APK on a compatible installation. The Android launcher label may still show ThriveStride until a native APK update. The package ID, data origin, signing configuration and health permissions remain unchanged. Verify actual delivery through Check for updates; export a backup before any uninstall.

Native version 1.0.20 adds an explicit system-back handler for the Settings dialog. Web interface 1.0.34 moves Check for updates directly into the Settings header area and uses history navigation for browser Back. Existing native 1.0.19 can receive the interface update but requires a new APK to receive the native gesture handler. Stable upgrade signing is not configured; back up records before replacing a debug build. No new permissions or package-ID changes.

Native 1.0.21 adds the selected Fuel Forward launcher icon and label; it includes the native 1.0.20 Settings Back fix. Web release 1.0.35 updates both PWA PNG icons. Installing the native APK is needed for Android launcher artwork; existing records are preserved when the APK is signed compatibly and installed over the original. Back up before any replacement.

## Native update policy (1.9.9 and later)
The dashboard version identifies the running interface, which can be newer than the installed Android APK. Compatible interface updates are downloaded directly, without a redundant APK installation prompt. When an Android code change needs a new APK, set `minimumNativeVersion` to the new release code; otherwise leave it unchanged. The updater offers a published APK only when the installed native version is below that minimum and the published APK meets it. Version 1.9.9 requires a one-time APK installation to deliver this corrected native updater. Install over the existing signed application; do not uninstall.
