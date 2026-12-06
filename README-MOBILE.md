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

For a local Android debug APK:

```bash
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Store distribution requires a properly signed release build. iOS distribution requires signing and provisioning in Xcode.

## Connect the AI backend

The native app has its own WebView storage, separate from the desktop browser. On the device, open Rainbow AI Settings and configure the **Inference Gateway Base URL** to the reachable HTTPS URL of your Rainbow AI FastAPI adapter. Keep model credentials and secrets on the server. The model server and tunnel must be online for inference; the bundled app shell does not include model weights or a Python backend.

## Data and privacy

Conversation and workspace data that the web app stores in localStorage remains local to that app installation/browser profile. It is not automatically synchronized between devices. The PWA/native offline cache contains static interface files only and never stores inference requests or responses.

## Notes

- The Capacitor app ID is `com.rainbowlord16.rainbowai`.
- The native bundle includes the existing HTML pages and local assets; it does not bundle the Python backend.
- The current responsive workspace already uses a drawer navigation on tablet-sized screens and a compact multi-row header on phones. This app setup preserves that behavior rather than forcing a game-style three-column layout onto a chat workspace.
