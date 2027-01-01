const api = typeof browser !== "undefined" ? browser : chrome;
const EXTENSIONS = /\.(wav|mp3|flac|ogg|opus|m4a|aac|wma|mp4|webm|mkv|mov|avi|ogv|m3u8|mpd)(?:$|[?#])/i;
const MEDIA_MIME = /^(audio|video)\//i;
const PLAYER = api.runtime.getURL("player.html");
let settings = {autoIntercept:false, excludedHosts:[]};
const contextTitles = new Map();

api.storage.local.get(settings).then(value => { settings = {...settings, ...value}; });
api.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  for (const key of ["autoIntercept", "excludedHosts"]) {
    if (changes[key]) settings[key] = changes[key].newValue;
  }
});

function validHttpUrl(value) {
  try {
    const u = new URL(String(value || "").trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
  } catch { return ""; }
}
function playerUrl(url = "", title = "") {
  const params = new URLSearchParams();
  if (url) params.set("url", url);
  if (title) params.set("title", title);
  return PLAYER + (params.size ? "?" + params.toString() : "");
}
function titleFor(url) {
  try {
    const u = new URL(url);
    let value = "";
    for (const key of ["f", "filename", "file", "name", "title"]) {
      value = u.searchParams.get(key) || "";
      if (value) break;
    }
    if (!value) value = u.pathname.split("/").filter(Boolean).pop() || "";
    try { value = decodeURIComponent(value); } catch {}
    value = value.replace(/\.[a-z0-9]{1,8}$/i, "").replace(/[._-]+/g, " ")
      .replace(/\s+/g, " ").replace(/^download(?:ing)?\b[\s:|_-]*/i, "")
      .replace(/[\s:|_-]*download(?:ing)?$/i, "").trim();
    return value || u.hostname;
  } catch { return "Media"; }
}
function isExcluded(url) {
  let host;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return true; }
  return (Array.isArray(settings.excludedHosts) ? settings.excludedHosts : [])
    .some(item => {
      const domain = String(item).trim().toLowerCase().replace(/^\.+|\.+$/g, "");
      return domain && (host === domain || host.endsWith("." + domain));
    });
}
function isMediaUrl(url) {
  try { const u = new URL(url); return EXTENSIONS.test(u.pathname + u.search); }
  catch { return false; }
}
function pruneContextTitles() {
  const now = Date.now();
  for (const [key, value] of contextTitles) if (now - value.time > 15000) contextTitles.delete(key);
  while (contextTitles.size > 200) contextTitles.delete(contextTitles.keys().next().value);
}
api.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== "msw-context-target" || !sender.tab || typeof message.url !== "string") return;
  const url = validHttpUrl(message.url);
  if (!url) return;
  const key = sender.tab.id + ":" + sender.frameId + ":" + url;
  contextTitles.set(key, {title:String(message.title || "").replace(/\s+/g, " ").trim().slice(0, 500), time:Date.now()});
  pruneContextTitles();
});

async function setupContextMenus() {
  if (!api.contextMenus) return;
  try {
    await api.contextMenus.removeAll();
    await api.contextMenus.create({
      id:"msw-play-link",
      title:"Play in Media Stream Wrapper",
      contexts:["link", "audio", "video", "selection"]
    });
  } catch (error) { console.warn("Could not register Media Wrapper context menu:", error); }
}
api.runtime.onInstalled.addListener(setupContextMenus);
if (api.runtime.onStartup) api.runtime.onStartup.addListener(setupContextMenus);

if (api.contextMenus) {
  api.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== "msw-play-link") return;
    let raw = info.linkUrl || info.srcUrl || "";
    if (!raw && info.selectionText) {
      const match = String(info.selectionText).match(/https?:\/\/[^\s<>"']+/i);
      raw = match ? match[0].replace(/[),.;]+$/, "") : "";
    }
    const url = validHttpUrl(raw);
    if (!url) return;
    const frameId = Number.isInteger(info.frameId) ? info.frameId : 0;
    const key = (tab?.id ?? -1) + ":" + frameId + ":" + url;
    const item = contextTitles.get(key);
    contextTitles.delete(key);
    pruneContextTitles();
    api.tabs.create({url:playerUrl(url, item?.title || titleFor(url))});
  });
}
if (api.commands) {
  api.commands.onCommand.addListener(command => {
    if (command === "open-media-player") api.tabs.create({url:playerUrl()});
  });
}

function isPlayerRequest(details) {
  const base = api.runtime.getURL("");
  return !!((details.documentUrl && details.documentUrl.startsWith(base)) ||
    (details.originUrl && details.originUrl.startsWith(base)));
}
if (api.webRequest) {
  try {
    api.webRequest.onBeforeRequest.addListener(details => {
      if (!settings.autoIntercept || details.tabId < 0 || details.type !== "main_frame" ||
          isPlayerRequest(details) || !isMediaUrl(details.url) || isExcluded(details.url)) return;
      return {redirectUrl:playerUrl(details.url, titleFor(details.url))};
    }, {urls:["<all_urls>"], types:["main_frame"]}, ["blocking"]);
  } catch (error) { console.warn("Blocking navigation interception unavailable:", error); }

  try {
    api.webRequest.onHeadersReceived.addListener(details => {
      if (!isPlayerRequest(details)) return;
      const headers = details.responseHeaders || [];
      const mimeHeader = headers.find(h => h.name.toLowerCase() === "content-type");
      const disposition = headers.find(h => h.name.toLowerCase() === "content-disposition");
      if (!disposition || !/^attachment/i.test(disposition.value || "")) return;
      const mime = (mimeHeader?.value || "").split(";")[0].trim();
      if (!MEDIA_MIME.test(mime) && !isMediaUrl(details.url)) return;
      return {responseHeaders:headers.filter(h => h.name.toLowerCase() !== "content-disposition")};
    }, {urls:["<all_urls>"]}, ["blocking", "responseHeaders"]);
  } catch (error) { console.warn("Response header override unavailable:", error); }
}