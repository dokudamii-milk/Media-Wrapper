const api = typeof browser !== "undefined" ? browser : chrome;
const EXTENSIONS = /\.(wav|mp3|flac|ogg|opus|m4a|aac|wma|mp4|webm|mkv|mov|avi|ogv|m3u8)(?:$|[?#])/i;
const MEDIA_MIME = /^(audio|video)\//i;
const PLAYER = api.runtime.getURL("player.html");
const pending = new Set();
async function enabled(){try{return (await api.storage.local.get({autoIntercept:false})).autoIntercept;}catch{return false;}}
function playerUrl(url){return PLAYER+"?url="+encodeURIComponent(url);}
function isPlayer(details){const base=api.runtime.getURL("");return !!(details.documentUrl&&details.documentUrl.startsWith(base))||!!(details.originUrl&&details.originUrl.startsWith(base));}
function mediaUrl(url){try{return EXTENSIONS.test(new URL(url).pathname+new URL(url).search);}catch{return false;}}
if(api.contextMenus){api.runtime.onInstalled.addListener(()=>{api.contextMenus.removeAll(()=>api.contextMenus.create({id:"msw-play-link",title:"Play Link in Media Wrapper",contexts:["link"]}));});api.contextMenus.onClicked.addListener((info)=>{if(info.menuItemId==="msw-play-link"&&info.linkUrl)api.tabs.create({url:playerUrl(info.linkUrl)});});}
if(api.webRequest){
  // Firefox MV3 supports blocking webRequest listeners. Chromium MV3 does not allow
  // general-purpose blocking listeners for ordinary consumer-installed extensions.
  try{api.webRequest.onBeforeRequest.addListener(async details=>{if(details.tabId<0||isPlayer(details)||pending.has(details.requestId))return; if(await enabled()&&details.type==="main_frame"&&mediaUrl(details.url)){pending.add(details.requestId);return {redirectUrl:playerUrl(details.url)};}},{urls:["<all_urls>"],types:["main_frame"]},["blocking"]);}catch(e){console.warn("Blocking navigation interception unavailable:",e);}
  try{api.webRequest.onHeadersReceived.addListener(details=>{if(!isPlayer(details)&&!details.url.startsWith(api.runtime.getURL("")))return;const headers=details.responseHeaders||[];let mime="",attachment=false;for(const h of headers){if(h.name.toLowerCase()==="content-type")mime=(h.value||"").split(";")[0].trim();if(h.name.toLowerCase()==="content-disposition"&&/^attachment/i.test(h.value||""))attachment=true;}if(!attachment)return;const looksMedia=MEDIA_MIME.test(mime)||mediaUrl(details.url);if(!looksMedia)return;return {responseHeaders:headers.filter(h=>h.name.toLowerCase()!=="content-disposition")};},{urls:["<all_urls>"]},["blocking","responseHeaders"]);}catch(e){console.warn("Response header override unavailable:",e);}
}
