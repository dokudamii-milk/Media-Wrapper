# Media Stream Wrapper

A dependency-free WebExtension that opens direct and embedded audio/video URLs in a dedicated HTML5 player. It is designed as a quick play launcher, not a downloader or media library.

## Structure

- Root files: Firefox MV3 build (Firefox 115+).
- `chromium/`: self-contained Chromium MV3 build.

## Compatibility notes

- **Firefox:** The root `manifest.json` uses the requested Gecko ID and minimum version. Its blocking webRequest navigation listener redirects known direct media file extensions to the player. The response-header listener removes attachment disposition for media requests initiated by the extension player.
- **Chrome / Edge / Brave:** Load the `chromium/` folder. Chromium MV3 prohibits general blocking `webRequest` listeners for ordinary consumer-installed extensions, so global automatic interception is unavailable in this build. Popup playback and right-click playback remain available.
- Separate manifests are necessary because Firefox 115 MV3 supports background scripts while Chromium MV3 requires a service worker.
- Actual playback depends on browser codecs. AVI, WMA, some FLAC/HLS variants, DRM, expiring/authenticated URLs, hotlink protection, and server policies may prevent playback. Copy URL provides a VLC/mpv handoff, but cannot transfer browser cookies.
- A browser cannot guarantee interception of arbitrary attachment downloads. Firefox's navigation redirect currently targets known media extensions; response MIME and attachment checks are used when processing player responses.

## Firefox installation

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select the root `manifest.json`.
4. Temporary add-ons are removed when Firefox restarts; load it again after restart.

## Chromium installation

1. Open `chrome://extensions`, `edge://extensions`, or `brave://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `chromium/` directory.

## Packaging

- **Firefox XPI:** From the repository root run:
  ```sh
  zip -r media-stream-wrapper.xpi manifest.json background.js popup.html popup.js player.html player.js styles.css link-title.js
  ```
- **Chromium ZIP:** From the repository root run:
  ```sh
  cd chromium && zip -r ../media-stream-wrapper-chromium.zip .
  ```

Firefox may require signing for permanent distribution. Temporary loading is suitable for local testing.

## Usage

- **Paste and play:** Open the toolbar popup, paste an HTTP(S) media URL, and press the round Play button.
- **Firefox right-click to play:** Right-click a link, an embedded audio/video element, or selected URL text and choose **Play in Media Stream Wrapper**. Embedded media sources and useful page/link titles are passed to the player where available. The Chromium build retains its link context-menu action.
- **Firefox keyboard shortcut:** Press **Alt+Shift+P** to open the player. Change it at `about:addons` → gear menu → **Manage Extension Shortcuts**.
- **Auto-intercept:** Toggle **Auto-Intercept Media Links** in the Firefox popup to redirect supported direct media-file navigations into the player.
- **History:** The History tab stores up to 100 previously pasted or launched URLs and displays a readable title. Select an entry to play it again or remove it.
- On the player page, Space toggles playback and Left/Right seek five seconds.

The extension does not download, queue, or manage media files.