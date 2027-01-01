const api = typeof browser !== "undefined" ? browser : chrome;
const $ = id => document.getElementById(id);
const media = $("media");
let history = [], currentUrl = "", currentTitle = "", mediaKind = "video", seeking = false, loadToken = 0;
let preferences = {playbackSpeed:1, playbackVolume:1};
const valid = value => { try { const u = new URL(value); return ["http:","https:"].includes(u.protocol); } catch { return false; } };
function titleFor(url) {
  try {
    const u = new URL(url); let value = "";
    for (const key of ["f","filename","file","name","title"]) { value = u.searchParams.get(key) || ""; if (value) break; }
    if (!value) value = u.pathname.split("/").filter(Boolean).pop() || "";
    try { value = decodeURIComponent(value); } catch {}
    value = value.replace(/\.[a-z0-9]{1,8}$/i,"").replace(/[._-]+/g," ").replace(/\s+/g," ")
      .replace(/^download(?:ing)?\b[\s:|_-]*/i,"").replace(/[\s:|_-]*download(?:ing)?$/i,"").trim();
    return value || u.hostname;
  } catch { return "Media"; }
}
function detectKind(url) {
  let path = "";
  try { path = new URL(url).pathname.toLowerCase(); } catch {}
  if (/\.(mp3|m4a|m4b|aac|ogg|oga|opus|wav|flac|weba|aiff?)$/.test(path)) return "audio";
  return "video";
}
function formatTime(time) {
  if (!Number.isFinite(time) || time < 0) return "0:00";
  const total = Math.floor(time);
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2,"0");
}
async function saveHistory() { await api.storage.local.set({urlHistory:history}); renderHistory(); }
function renderHistory() {
  const list = $("historyList"); list.replaceChildren();
  history.forEach((item,index) => {
    const row = document.createElement("div"); row.className = "history-item";
    const play = document.createElement("button"); play.type = "button"; play.className = "history-url";
    play.textContent = item.title; play.title = item.title; play.onclick = () => playUrl(item.url,item.title);
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "×";
    remove.title = "Remove from history"; remove.setAttribute("aria-label","Remove " + item.title);
    remove.onclick = () => removeHistory(index); row.append(play,remove); list.append(row);
  });
  $("emptyHistory").hidden = history.length > 0;
}
async function addHistory(url,title = "") {
  if (!valid(url)) { $("error").textContent = "Please enter a valid HTTP(S) URL."; return false; }
  history = [{url,title:String(title || "").trim() || titleFor(url)},...history.filter(item => item.url !== url)].slice(0,100);
  await saveHistory(); return true;
}
async function removeHistory(index) { history.splice(index,1); await saveHistory(); }
function showTab(tab) {
  const showHistory = tab === "history";
  $("playerPanel").hidden = showHistory; $("historyPanel").hidden = !showHistory;
  $("playerTab").classList.toggle("active",!showHistory); $("historyTab").classList.toggle("active",showHistory);
  $("playerTab").setAttribute("aria-selected",String(!showHistory));
  $("historyTab").setAttribute("aria-selected",String(showHistory));
}
function setKind(kind) {
  mediaKind = kind; const audio = kind === "audio";
  $("stage").classList.add("has-media"); $("stage").classList.remove("audio-playing");
  $("emptyState").hidden = true; media.hidden = false; $("stage").classList.toggle("audio",audio);
  $("mode").hidden = audio; $("pip").hidden = audio || typeof media.requestPictureInPicture !== "function";
  media.controls = !audio; $("controls").classList.toggle("native-video-controls",!audio);
  $("audioBadgeTitle").textContent = audio ? "Audio" : "Video";
  $("audioTitle").textContent = currentTitle || titleFor(currentUrl);
  $("mediaKind").textContent = audio ? "AUDIO" : "VIDEO";
}
function updateSeek() {
  const duration = Number.isFinite(media.duration) ? media.duration : 0;
  if (duration > 0) {
    $("seek").max = String(duration);
    if (!seeking) $("seek").value = String(Math.min(media.currentTime,duration));
    $("currentTime").textContent = formatTime(media.currentTime); $("duration").textContent = formatTime(duration);
    $("seek").disabled = false;
  } else {
    $("seek").max = "0"; $("seek").value = "0"; $("seek").disabled = true;
    $("currentTime").textContent = formatTime(media.currentTime); $("duration").textContent = "--:--";
  }
}
function resetPlayer() {
  loadToken++; media.pause(); media.removeAttribute("src"); media.load();
  currentUrl = ""; currentTitle = ""; mediaKind = "video"; seeking = false;
  $("urlInput").value = ""; $("emptyState").hidden = false; media.hidden = true;
  $("stage").classList.remove("has-media","audio","audio-playing","compact");
  $("controls").classList.remove("native-video-controls"); $("mode").hidden = false;
  $("mode").textContent = "Compact Video Mode"; $("audioBadgeTitle").textContent = "Audio";
  $("audioTitle").textContent = ""; $("mediaKind").textContent = "AUDIO";
  $("playPause").textContent = "Play"; $("seek").value = "0"; $("seek").max = "0"; $("seek").disabled = true;
  $("currentTime").textContent = "0:00"; $("duration").textContent = "--:--";
  $("error").textContent = ""; $("message").textContent = "Player cleared.";
}
async function playUrl(url,providedTitle = "") {
  if (!valid(url)) { $("error").textContent = "Please enter a valid HTTP(S) URL."; return; }
  const token = ++loadToken;
  currentUrl = url; currentTitle = String(providedTitle || "").trim() || titleFor(url);
  $("urlInput").value = url; $("error").textContent = ""; $("message").textContent = "Loading media…";
  showTab("player"); setKind(detectKind(url));
  media.pause(); media.preload = "metadata"; media.removeAttribute("src");
  media.src = url; media.load();
  try {
    await media.play();
    if (token === loadToken) $("message").textContent = "Playing.";
  } catch {
    if (token === loadToken && !media.error) $("message").textContent = "Media is ready. Press Play to start.";
  }
}
async function persistPreference(key,value) {
  preferences[key] = value;
  try { await api.storage.local.set({[key]:value}); } catch {}
}
$("urlForm").addEventListener("submit",async event => {
  event.preventDefault(); const url = $("urlInput").value.trim();
  if (await addHistory(url)) await playUrl(url);
});
$("playerTab").onclick = () => showTab("player");
$("historyTab").onclick = () => showTab("history");
$("resetPlayer").onclick = resetPlayer;
$("speed").onchange = () => { media.playbackRate = Number($("speed").value); persistPreference("playbackSpeed",media.playbackRate); };
$("volume").oninput = () => { media.volume = Number($("volume").value); };
$("volume").onchange = () => persistPreference("playbackVolume",media.volume);
$("mode").onclick = () => {
  if (mediaKind === "audio") return;
  $("stage").classList.toggle("compact");
  $("mode").textContent = $("stage").classList.contains("compact") ? "Switch to Video Mode" : "Compact Video Mode";
};
$("fullscreen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $("stage").requestFullscreen();
  } catch { $("message").textContent = "Fullscreen is unavailable in this browser context."; }
};
$("pip").onclick = async () => {
  try {
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else if (typeof media.requestPictureInPicture === "function") await media.requestPictureInPicture();
    else $("message").textContent = "Picture-in-Picture is not supported here.";
  } catch { $("message").textContent = "Picture-in-Picture is unavailable for this media."; }
};
$("clearHistory").onclick = async () => { history = []; await saveHistory(); };
$("copy").onclick = async () => {
  if (!currentUrl) return;
  try { await navigator.clipboard.writeText(currentUrl); $("message").textContent = "URL copied for VLC / mpv."; }
  catch { $("message").textContent = "Clipboard access failed. URL: " + currentUrl; }
};
$("seek").addEventListener("input",() => { seeking = true; $("currentTime").textContent = formatTime(Number($("seek").value)); });
$("seek").addEventListener("change",() => {
  const target = Number($("seek").value);
  if (Number.isFinite(target) && Number.isFinite(media.duration)) {
    try {
      const bounded = Math.max(0,Math.min(target,media.duration));
      if (typeof media.fastSeek === "function") media.fastSeek(bounded); else media.currentTime = bounded;
      $("message").textContent = "Seeking…";
    } catch { $("message").textContent = "This media source does not support seeking at that position."; }
  }
  seeking = false; updateSeek();
});
$("playPause").onclick = () => {
  if (media.paused) media.play().catch(() => { $("message").textContent = "Playback was blocked. Use the native Play control."; });
  else media.pause();
};
media.addEventListener("loadstart",() => { $("message").textContent = "Connecting…"; });
media.addEventListener("waiting",() => { $("message").textContent = "Buffering…"; });
media.addEventListener("stalled",() => { $("message").textContent = "Waiting for the media source…"; });
media.addEventListener("canplay",() => { if (!media.paused) $("message").textContent = "Playing."; else $("message").textContent = "Ready to play."; });
media.addEventListener("timeupdate",updateSeek);
media.addEventListener("seeked",() => { updateSeek(); $("message").textContent = media.paused ? "Seek complete." : "Playing."; });
media.addEventListener("durationchange",updateSeek);
media.addEventListener("loadedmetadata",() => { updateSeek(); $("message").textContent = "Media loaded."; });
media.addEventListener("progress",updateSeek);
media.addEventListener("play",() => { $("playPause").textContent = "Pause"; $("stage").classList.toggle("audio-playing",mediaKind === "audio"); });
media.addEventListener("pause",() => { $("playPause").textContent = "Play"; $("stage").classList.remove("audio-playing"); });
media.addEventListener("ended",() => { $("playPause").textContent = "Replay"; $("stage").classList.remove("audio-playing"); });
media.addEventListener("volumechange",() => { $("volume").value = String(media.volume); });
media.addEventListener("error",() => {
  const messages = ["Unknown media error.","The media request was aborted.","The media could not be decoded. The format or codec may be unsupported.","The media source could not be loaded. It may be unavailable, require authentication, or block playback."];
  $("error").textContent = messages[media.error?.code || 0] || messages[0];
  $("message").textContent = "Playback failed.";
});
document.addEventListener("keydown",event => {
  if (["INPUT","SELECT","TEXTAREA","BUTTON"].includes(document.activeElement?.tagName)) return;
  if (event.code === "Space") { event.preventDefault(); media.paused ? media.play().catch(() => {}) : media.pause(); }
  else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    if (Number.isFinite(media.duration)) {
      event.preventDefault();
      media.currentTime = Math.max(0,Math.min(media.duration,media.currentTime + (event.key === "ArrowLeft" ? -5 : 5)));
    }
  }
});
(async () => {
  media.preload = "none"; media.hidden = true; media.volume = preferences.playbackVolume;
  try {
    const data = await api.storage.local.get({urlHistory:[],playbackSpeed:1,playbackVolume:1});
    preferences = {playbackSpeed:Number(data.playbackSpeed) || 1,playbackVolume:Number.isFinite(Number(data.playbackVolume)) ? Number(data.playbackVolume) : 1};
    media.playbackRate = preferences.playbackSpeed; media.volume = preferences.playbackVolume;
    $("speed").value = String(preferences.playbackSpeed); $("volume").value = String(preferences.playbackVolume);
    history = Array.isArray(data.urlHistory) ? data.urlHistory.map(item => {
      const url = typeof item === "string" ? item : item && typeof item.url === "string" ? item.url : "";
      return url && valid(url) ? {url,title:(item && typeof item.title === "string" && item.title.trim()) || titleFor(url)} : null;
    }).filter(Boolean).slice(0,100) : [];
    renderHistory();
    const params = new URLSearchParams(location.search), incoming = params.get("url"), incomingTitle = params.get("title") || "";
    if (incoming && await addHistory(incoming,incomingTitle)) await playUrl(incoming,incomingTitle);
  } catch (error) { $("error").textContent = "Player initialisation failed: " + error.message; }
})();