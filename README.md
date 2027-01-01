# Media Stream Wrapper

A lightweight, dependency-free WebExtension for launching direct audio/video URLs in a dedicated player. It is a copy/paste and right-click-to-play tool, not a downloader or media library.

## Builds

- Root: Firefox MV3 build (Firefox 115+).
- `chromium/`: separate Chromium MV3 build. Chromium consumer MV3 does not allow general blocking `webRequest` interception, so global auto-intercept is not available there.

## Firefox installation

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select the root `manifest.json`.
4. Reload the add-on after pulling updates. Temporary add-ons are removed when Firefox restarts.

## Usage

- **Paste and play:** Open the toolbar popup, paste an HTTP(S) media URL, and press the round Play button.
- **Right-click:** Right-click a media link, embedded audio/video element, or selected URL text and choose **Play in Media Stream Wrapper**.
- **Shortcut:** Press **Alt+Shift+P** to open a blank player. Change the shortcut at `about:addons` → gear menu → **Manage Extension Shortcuts**.
- **Auto-intercept:** Enable the toggle to redirect supported direct media-file navigations into the player. Open **Auto-intercept site exclusions** to list hostnames (one per line); a hostname also excludes its subdomains.
- **Recent URL:** The popup offers the most recent history entry for one-click replay.
- **Player:** Audio has a custom seek bar, volume, and speed. Video uses native browser controls to avoid duplicate controls. Fullscreen and Picture-in-Picture buttons are available when supported. Volume and playback speed are remembered.
- **History:** Stores up to 100 recently played URLs, displaying titles rather than raw URLs. Entries can be replayed or removed.

## Compatibility and limitations

- Firefox auto-interception currently recognises known media extensions. It cannot reliably identify every extensionless media URL before navigation.
- The all-sites content script and host access remain broad because right-click title/source capture must work on arbitrary websites. The auto-intercept exclusion list controls navigation interception, not content-script access.
- Playback depends on browser codecs and the remote server. DRM, authentication, expiring URLs, hotlink protection, unsupported codecs, and server policies can prevent playback. VLC/mpv handoff cannot carry browser session cookies.
- Picture-in-Picture and fullscreen depend on browser support and media eligibility.
- No download manager, playlist, queue, or media-library features are included.

## Validation

A GitHub Actions workflow checks manifest JSON, JavaScript syntax, referenced root files, and key player/popup element IDs on pushes and pull requests. This is static validation; it does not replace testing in Firefox.

## Packaging

From the repository root, create a Firefox XPI with:

```sh
zip -r media-stream-wrapper.xpi manifest.json background.js link-title.js popup.html popup.js player.html player.js styles.css icons
```

Firefox may require signing for permanent distribution. Temporary loading is suitable for local testing.
