# Rainbow AI platform experience plan

## Product rule

Rainbow AI detects the operating system, device form factor, runtime, and available capabilities automatically. There is **no manual cross-platform appearance override**. Shared product features and data remain common; presentation and integrations adapt to the host platform.

Implementation order: **iOS/iPadOS → macOS → Android compatibility → Windows Fluent**. Android compatibility and Windows presentation can now be developed in parallel, while keeping their styles strictly isolated.

Use platform conventions as inspiration and use supported system APIs. Do not copy proprietary artwork, icons, trademarks, or exact branded interface assets. Do not claim native integration when a browser/PWA implementation only approximates it.

## Current repository audit

- The project is a shared web workspace packaged with Capacitor 9.1.
- The native app ID is `com.rainbowlord16.rainbowai`.
- The mobile build recursively copies nested CSS/JS assets into `www/`.
- iOS CI currently builds an unsigned iOS Simulator app on macOS 26. It does not produce a signed device IPA or App Store/TestFlight build.
- Android CI builds a debug APK. The existing Android layout must remain unchanged while Apple experiences are developed.
- The PWA manifest currently declares only a 180×180 PNG and an SVG. Native app icons are not currently committed as generated iOS/Android platform projects.
- The main workspace already has a responsive phone/tablet/desktop layout, safe-area CSS variables, a floating mobile tab bar, and a Capacitor iOS `contentInset: automatic` setting.
- The existing service worker owns an explicit static precache list and versioned cache name.

## Runtime detection foundation

`js/core/platform-experience.js` publishes read-only `window.RainbowPlatform` and document attributes:

- `data-rw-platform`: ios, ipados, macos, android, windows, linux, other
- `data-rw-device`: phone, tablet, desktop
- `data-rw-runtime`: native, pwa, browser
- `data-rw-browser`: best-effort browser family
- Capability flags: backdrop filter, safe area, touch, hover, fine pointer, reduced motion, increased contrast, reduced transparency, share, clipboard, notifications, service worker, Push API, and File System Access API
- Browser family is best-effort and distinguishes Android Chrome, Samsung Internet, Android WebView, Edge, Opera, and Firefox from one another where their user-agent tokens are present. Browser identification is descriptive only; feature support must still be checked through capability detection.

OS detection is best-effort. Feature selection must use capability flags and progressive enhancement rather than assuming every browser version supports every API. iPadOS desktop-class Safari is detected using the Mac-like user agent plus touch points. User-Agent Client Hints are used only as an optional hint.

## iOS and iPadOS implementation checklist

### Visual hierarchy and navigation
- [x] Liquid Glass-inspired treatment for navigation and controls only, not content cards or message surfaces.
- [x] Floating bottom navigation on iPhone with content visibly scrolling beneath it.
- [x] Appropriate tab-bar safe-area clearance and keyboard avoidance.
- [x] iPad navigation adapts by available width: top tab bar in compact tablet windows, persistent sidebar in wider windows, and compact bottom dock in narrow split views.
- [ ] Sidebar and navigation controls remain distinct from the content layer.
- [ ] Use standard content materials for panels and reading surfaces.
- [ ] Avoid excessive blur, layered glass, and low-contrast text.
- [x] Respect reduced transparency, increased contrast, and forced-colors accessibility modes.
- [ ] Test light/dark appearance and all Rainbow themes.

### iPhone interaction
- [ ] Edge-safe layout for notch, Dynamic Island, and home indicator.
- [ ] System share sheet where available.
- [ ] Native file/photo picker integration.
- [ ] Camera capture flow and permission explanations.
- [ ] Haptic feedback only for meaningful actions and only when supported.
- [ ] Native push notifications in Capacitor; Web Push for eligible installed Home Screen web apps.
- [ ] Keyboard, focus, selection, paste, and scroll-to-composer behaviour.
- [ ] Deep links and app URL handling.
- [ ] Biometric unlock only if a secure native implementation and clear user benefit exist.
- [ ] App lifecycle, background/foreground and network-reconnect handling.
- [ ] Correct status bar, launch screen, icon, and app metadata.

### System-level discovery and productivity (native app scope)
- [ ] App Intents for supported Rainbow actions, such as starting a chat or opening a saved workspace.
- [ ] Siri and Shortcuts actions backed by App Intents.
- [ ] Spotlight indexing for user-approved, locally available workspace entities; define privacy boundaries before indexing chat content.
- [ ] Home Screen and Lock Screen widgets only where a genuinely useful, privacy-safe summary/action exists.
- [ ] Live Activities only if Rainbow introduces a real-time task that benefits from persistent status; do not add decorative Live Activities.
- [ ] Action button integration only for a clearly scoped quick action and supported devices.
- [ ] Focus-aware notification behaviour and user-controlled notification categories.
- [ ] Notification actions and deep links into the correct conversation or workspace.
- [ ] App privacy disclosures, permission purpose strings, and data minimisation for every native capability.
- [ ] Background tasks only for work that is permitted, useful, and safe to resume; never assume the OS grants unlimited background execution.

These integrations are native-app work. Apple's App Intents framework is the route for making app actions discoverable through Siri, Spotlight, Shortcuts, widgets, and related system experiences. Web/PWA code alone cannot provide the full native integration.

### iPad interaction
- [ ] Adaptive sidebar and tab navigation.
- [ ] Portrait/landscape and window resizing.
- [ ] Split View and Stage Manager validation for native app.
- [ ] External keyboard shortcuts and focus navigation.
- [ ] Pointer hover, cursor and trackpad behaviour.
- [ ] Drag/drop files and text where appropriate.
- [ ] Apple Pencil only where it provides real value.
- [ ] Multitasking and scene/window support assessed separately from the current single-WebView shell.

### Accessibility
- [ ] VoiceOver semantics and focus order.
- [ ] Dynamic Type / browser text zoom without clipping.
- [ ] Reduce Motion and Reduce Transparency.
- [ ] Increased Contrast and sufficient contrast in every theme.
- [ ] Minimum comfortable hit areas and clear focus states.
- [ ] Announcements for loading, errors, and chat updates.

### Web/PWA versus native boundary
- [ ] Validate Home Screen web-app launch and standalone display.
- [ ] Validate safe-area CSS and viewport-fit.
- [ ] Validate Web Push only after explicit permission and service-worker subscription handling.
- [ ] Native push, haptics, biometric auth, native share, and richer picker integration require native APIs/plugins.
- [ ] Do not describe a CSS glass surface as system-provided Liquid Glass.
- [ ] Confirm current Safari/WebKit support at implementation time.

## Initial iOS/iPadOS web presentation implemented

- [x] Automatic platform/device/runtime/capability detection is loaded before app modules on all five primary HTML pages.
- [x] iOS/iPadOS-only stylesheet adds a floating translucent iPhone dock, width-adaptive iPad top tabs, safe-area spacing, accessible focus states, keyboard-safe composer clearance, and reduced-transparency/reduced-motion/high-contrast fallbacks.
- [x] Platform stylesheet is loaded last in the shared workspace cascade and precached by service worker v81.
- [ ] Validate visually on real iPhone and iPad hardware and current Safari. Physical-device visual confirmation remains outstanding; the user is working from Android hardware.
- [ ] Complete native-only integrations and establish persistent iOS project generation before adding Swift/App Intents code.
- [x] Implemented width-adaptive iPad top tabs/sidebar behaviour in the web workspace; physical iPad visual validation remains outstanding.

## macOS implementation checklist

### Window and navigation
- [ ] Resizable, hideable sidebar and adaptable workspace.
- [ ] Window-aware responsive layout, including narrow split windows.
- [ ] Full-screen and restored-window behaviour.
- [ ] Toolbar with carefully selected high-frequency actions.
- [ ] Menu-bar commands for all important actions in a true native wrapper.
- [ ] File, Edit, View, Window, and Help command structure assessed for native packaging.
- [ ] Standard window controls remain owned by macOS, not recreated in webpage content.
- [x] macOS-only translucent material treatment for sidebar and workspace toolbar; standard theme surfaces remain on conversation content.
- [ ] Native titlebar/toolbar integration evaluated for a native shell.

### Keyboard and pointer
- [ ] Command-based shortcuts, with conflict-free mappings.
- [ ] Full keyboard navigation and visible focus.
- [ ] Context menus and secondary-click support.
- [ ] Trackpad gestures where meaningful.
- [ ] Precise text selection and copy/paste.
- [ ] Drag/drop files.
- [x] Pointer hover states gated by hover-capable fine pointers, with visible keyboard focus.
- [x] Reduced-transparency and reduced-motion fallbacks in the macOS presentation layer.

### System integration
- [ ] App Intents and Shortcuts for meaningful app actions.
- [ ] Spotlight integration for app navigation and approved content.
- [ ] Native notifications and notification actions.
- [ ] Native share and open/save panels.
- [ ] App menu and Dock behaviour.
- [ ] Services and drag/drop integration where useful.
- [ ] Multiple windows and state restoration, only if the app's data model supports them.
- [ ] App lifecycle and background task rules.
- [ ] Open/save panels and file export.
- [ ] Notifications and notification actions.
- [ ] Share integration.
- [ ] Dock icon, app menu, About, Preferences/Settings and Quit conventions in native wrapper.
- [ ] Multiple windows only if app state and routing support them.
- [ ] Accessibility APIs and VoiceOver.
- [ ] App lifecycle and state restoration.
- [ ] Native signing, notarization, and distribution plan assessed separately.

## Native project and build pipeline constraint

The current repository does not track `ios/` or `android/`. The iOS workflow runs `npx cap add ios` and `npx cap sync ios` on every build, producing a fresh generated project for an unsigned simulator artifact. This is sufficient for web-shell simulator builds, but it is not yet a durable home for custom Swift code, entitlements, app extensions, App Intents, widgets, or other native targets.

Before implementing native-only Apple integrations:
- [ ] Decide and implement a reproducible persistent iOS project strategy.
- [ ] Preserve native project files and capabilities across CI builds.
- [ ] Establish signing/provisioning separately from simulator builds.
- [ ] Keep secrets and signing credentials out of Git.
- [ ] Add device/simulator tests for each native integration.
- [ ] Document which features work in Safari PWA versus Capacitor native app.

## Android compatibility pass

The Android visual design remains the existing shared Rainbow AI design. Android receives no Liquid Glass restyling and no separate appearance override.

- [x] Keep Android OS/device/runtime detection separate from Apple and Windows presentation.
- [x] Distinguish common Android browser runtimes: Chrome, Samsung Internet, Android WebView, Edge, Opera, and Firefox when identifiable from their user-agent tokens.
- [x] Keep Android phone and tablet form factors distinct, including the Galaxy Tab SM-X200 regression fixture.
- [x] Preserve the existing responsive touch layout and Capacitor/PWA/browser runtime classification.
- [x] Add an Android-only visual viewport bridge that tracks the on-screen keyboard and updates the app shell height while an editable field is focused.
- [x] Reduce composer bottom clearance while the keyboard is open and temporarily clear the bottom navigation from the keyboard area.
- [x] Keep Android touch targets on manipulation semantics and preserve the shared visual design.
- [x] Add regression tests for Android browser identification, keyboard viewport updates, and non-Android isolation.
- [ ] Run the Android build and browser/device regression matrix.
- [ ] Verify touch activation, scrolling, file selection, and PWA standalone behaviour across Android Chrome, Samsung Internet, and the Capacitor WebView.
- [ ] Confirm the unchanged Android appearance on the target tablet and a narrow phone viewport.

The browser label is informational, not a substitute for feature detection. Android-specific visual changes require a demonstrated compatibility need and must not alter the established design.

## Windows Fluent-inspired web presentation

- [x] Add a Windows-only stylesheet scoped to `data-rw-platform="windows"`.
- [x] Apply theme-aware translucent materials to the sidebar and workspace toolbar only; conversation content retains the selected Rainbow theme.
- [x] Add subtle hover/pressed states for fine pointers and clear keyboard focus.
- [x] Respect reduced transparency, reduced motion, increased contrast, and forced-colors modes.
- [x] Keep Windows styling isolated from Android, iOS/iPadOS, and macOS.
- [ ] Validate in current Edge and Chrome on Windows at normal, narrow, and maximized window sizes.
- [ ] Assess native Windows packaging, system notifications, share/open dialogs, and app lifecycle separately before claiming native integrations.

## Implementation gates

1. Inspect the current source and preserve existing UI contracts.
2. Build the platform detection layer before platform-specific styling.
3. Create separate owned CSS/JS modules for each platform.
4. Use feature detection and native plugin capability checks.
5. Add automated syntax, path, cache, and build checks.
6. Run simulator/device validation for each platform.
7. Do not ship an Apple-only CSS change that alters Android or Windows.


## Primary official references

- Apple Human Interface Guidelines, Materials: https://developer.apple.com/design/human-interface-guidelines/materials
- Adopting Liquid Glass: https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass
- iOS Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/designing-for-ios
- iPadOS tab bars and sidebar adaptation: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- macOS Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/designing-for-macos
- macOS toolbars: https://developer.apple.com/design/human-interface-guidelines/toolbars
- macOS menu bar: https://developer.apple.com/design/human-interface-guidelines/the-menu-bar
- Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- App Intents, Siri, Spotlight, Shortcuts, widgets, and Live Activities: https://developer.apple.com/documentation/appintents
- Web Push for iOS/iPadOS Home Screen web apps: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- Safari 26 Home Screen web-app behaviour: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/


## Initial macOS web presentation implemented

- [x] macOS-only stylesheet is scoped to `data-rw-platform="macos"`; iOS, iPadOS, Android, Windows, and Linux do not receive these rules.
- [x] Sidebar and workspace toolbar receive restrained translucent materials and subtle edge/highlight treatment.
- [x] Existing Rainbow theme surfaces remain responsible for chat messages and content panels.
- [x] Hover polish is limited to hover-capable fine pointers; keyboard focus remains visible.
- [x] Reduced-transparency, reduced-motion, increased-contrast, and forced-colors fallbacks are included.
- [x] Existing Command-key shortcuts are displayed with macOS Command glyphs in workspace hints and tooltips, with matching `aria-keyshortcuts` metadata.
- [x] Stylesheet is loaded at the end of the workspace cascade and precached by service worker v80.
- [ ] Validate visually on macOS Safari and Chromium at standard, narrow, and full-screen window sizes.
- [ ] Build a persistent native macOS wrapper before implementing AppKit/SwiftUI menus, native notifications, share/open panels, Spotlight, or App Intents.


## Cross-OS automated validation

- [x] Added a CI matrix for Ubuntu, Windows, and macOS to build the mobile web bundle, syntax-check the platform detector, run OS/device classification and Apple-style isolation tests, and compile all four platform stylesheets.
- [x] Regression coverage includes iPhone Safari, explicit iPad Safari, desktop-class iPadOS Safari, macOS Safari, Android tablet, Windows desktop, and ensuring platform-specific CSS does not leak across Android and Windows.
- [ ] Add browser-level visual regression coverage after a stable browser automation setup is established.
