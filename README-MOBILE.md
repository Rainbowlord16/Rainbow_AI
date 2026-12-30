# Rainbow AI mobile app

Rainbow AI can be installed as a Progressive Web App and packaged for Android and iOS with Capacitor. The native app bundles the existing web workspace and its companion pages. It continues to use the existing separately hosted Rainbow AI FastAPI/model gateway.

## What is included

- Main Rainbow AI workspace, portal, Language Book, and Calculator pages
- Existing themes, chat tools, projects, Canvas, agents, and local browser data behavior
- PWA app manifest and a conservative offline app-shell cache
- Capacitor configuration for Android and iOS

The service worker caches only static app-shell files. It does **not** cache chat requests, inference responses, gateway traffic, or player/user data.

## Install as a PWA

Deploy the repository over HTTPS, open `index.html` in a supported browser, then use the browser's Install App / Add to Home Screen action.

## Build the native apps

Requirements: Node.js 24+, Android Studio with a compatible Android SDK for Android builds, and Xcode on macOS for iOS builds.

```bash
npm install
npm run build:mobile

# First-time platform setup
npx cap add android
npx cap add ios

# Refresh native projects after web changes
npx cap sync

# Open native IDE projects
npx cap open android
npx cap open ios
```

For an unsigned iOS Simulator build, the repository also has a GitHub Actions workflow:

- Open [Build Rainbow AI iOS Simulator App](https://github.com/Rainbowlord16/Rainbow_AI/actions/workflows/ios-app.yml).
- Run the workflow manually, or let it run after a mobile frontend change.
- Download the `rainbow-ai-ios-simulator` artifact from a successful run.

The simulator build is unsigned and is for testing in the iOS Simulator. It is **not** an installable App Store IPA. The workflow builds the Capacitor-generated Xcode project and uploads a ZIP containing the simulator `.app`.

On your M2 Mac, the native project can be generated and opened locally:

```bash
npm install
npm run build:mobile
npx cap add ios       # first time only
npx cap sync ios
npx cap open ios
```

In Xcode, select your Apple development Team under Signing & Capabilities, choose your iPhone as the run destination, and build/run. App Store or TestFlight distribution additionally requires the appropriate Apple Developer account, signing, and provisioning.

For a local Android debug APK:

```bash
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Store distribution requires a properly signed release build. iOS distribution requires signing and provisioning in Xcode.

## Hybrid app updates

Rainbow AI uses a hybrid update path so normal interface improvements do not require a new APK:

- **Website/PWA:** the in-app **Update app** control checks the service worker and refreshes the latest website files. The service worker uses a network-first strategy with a cached app-shell fallback for offline startup.
- **Android/iOS native shell:** the same control checks the latest public GitHub Release, downloads the versioned `rainbow-ai-web-bundle.zip`, and applies the web bundle through the open-source Capacitor Updater plugin. The updater confirms successful startup and can roll back a failed bundle.
- **Native-only changes:** changes to Capacitor, native plugins, permissions, or platform projects still require a new APK/IPA. The updater compares the installed native version with the version required by the latest web bundle. On Android, a native-version mismatch reveals a **Download APK update** link. On iOS, a native-version mismatch is reported as requiring a new signed iOS build; an Android APK is never offered to iOS users. This repository currently provides an unsigned iOS Simulator build, not a distributable iOS app. Ordinary HTML, CSS, JavaScript, and image changes publish as live web updates and do not trigger a native build.

Live bundles are hosted as GitHub Release assets. Rainbow AI does not use a Capgo Cloud account or send updater statistics to Capgo. Updates require an internet connection; the last working local bundle remains available offline. Chats and settings remain in the app's existing local storage.

The Android workflow now runs for native-shell dependency/configuration changes or manual dispatch, not for routine frontend edits. It publishes the debug APK both as an Actions artifact and as a versioned GitHub Release asset for the in-app APK link. The first APK containing the updater is a one-time installation step; later frontend updates use the in-app button.

## Connect the AI backend

The native app has its own WebView storage, separate from the desktop browser. On the device, open Rainbow AI Settings and configure the **Inference Gateway Base URL** to the reachable HTTPS URL of your Rainbow AI FastAPI adapter. Keep model credentials and secrets on the server. The model server and tunnel must be online for inference; the bundled app shell does not include model weights or a Python backend.

## Data and privacy

Conversation and workspace data that the web app stores in localStorage remains local to that app installation/browser profile. It is not automatically synchronized between devices. The PWA/native offline cache contains static interface files only and never stores inference requests or responses.

## Notes

- The Capacitor app ID is `com.rainbowlord16.rainbowai`.
- The native bundle recursively includes the existing HTML pages and nested `css/` and `js/` modules, then builds the Capacitor updater bundle under `js/updates/`. It does not bundle the Python backend.
- The responsive workspace uses drawer navigation on tablet-sized screens and a compact multi-row header on phones. The tablet spacing refinement adds balanced gutters, panel gaps, and composer spacing at 768–1023px while preserving the desktop layout from 1024px upward. It intentionally keeps the chat workspace's drawer model rather than forcing a game-style three-column layout onto a chat workspace.

## Automated Android APK

The GitHub Actions workflow [Build Rainbow AI Android APK](https://github.com/Rainbowlord16/Rainbow_AI/actions/workflows/android-app.yml) creates a `rainbow-ai-android-debug` artifact after changes to the mobile app on `main`. Download the ZIP from a successful run and extract the APK. These are debug builds for testing, not Play Store releases. Debug signing keys on hosted runners are ephemeral, so a later APK may not install over an earlier one. For seamless in-place upgrades, configure a persistent private release keystore in GitHub Actions secrets and build a signed release APK.
