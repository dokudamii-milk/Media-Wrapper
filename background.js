const api = typeof browser !== "undefined" ? browser : chrome;
const EXTENSIONS = /\.(wav|mp3|flac|ogg|opus|m4a|aac|wma|mp4|webm|mkv|mov|avi|ogv|m3u8)(?:$|[?#])/i;
const MEDIA_MIME = /^(audio|video)\//i;
const PLAYER = api.runtime.getURL("player.html");
let autoIntercept = false;
api.storage.local.get({autoIntercept:false}).then(value=>{autoIntercept=!!value.autoIntercept;});
api.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&changes.autoIntercept)autoIntercept=!!changes.autoIntercept.newValue;});
function playerUrl(url,title=""){return PLAYER+"?url="+encodeURIComponent(url)+(title?"&title="+encodeURIComponent(title):"");}
const contextTitles=new Map();
api.runtime.onMessage.addListener((message,sender)=>{if(message?.type!=="msw-link-title"||!sender.tab||typeof message.url!=="string")return;const key=sender.tab.id+":"+sender.frameId+":"+message.url;contextTitles.set(key,{title:String(message.title||"").trim(),time:Date.now()});for(const [k,v] of contextTitles)if(Date.now()-v.time>15000)contextTitles.delete(k);});
function isPlayerRequest(details){const base=api.runtime.getURL("");return !!(details.documentUrl&&details.documentUrl.startsWith(base))||!!(details.originUrl&&details.originUrl.startsWith(base));}
function mediaUrl(url){try{const u=new URL(url);return EXTENSIONS.test(u.pathname+u.search);}catch{return false;}}
if(api.contextMenus){
  api.runtime.onInstalled.addListener(()=>{api.contextMenus.removeAll(()=>api.contextMenus.create({id:"msw-play-link",title:"Play Link in Media Wrapper",contexts:["link"]}));});
  api.contextMenus.onClicked.addListener((info,tab)=>{if(info.menuItemId!=="msw-play-link"||!info.linkUrl)return;const key=tab.id+":"+info.frameId+":"+info.linkUrl;const item=contextTitles.get(key);contextTitles.delete(key);api.tabs.create({url:playerUrl(info.linkUrl,item?.title||"")});});
}
if(api.webRequest){
  // Blocking listeners must be synchronous; keep the setting cached in memory.
  try{api.webRequest.onBeforeRequest.addListener(details=>{if(!autoIntercept||details.tabId<0||details.type!=="main_frame"||isPlayerRequest(details)||!mediaUrl(details.url))return;return {redirectUrl:playerUrl(details.url)};},{urls:["<all_urls>"],types:["main_frame"]},["blocking"]);}catch(e){console.warn("Blocking navigation interception unavailable:",e);}
  try{api.webRequest.onHeadersReceived.addListener(details=>{if(!isPlayerRequest(details))return;const headers=details.responseHeaders||[];const mimeHeader=headers.find(h=>h.name.toLowerCase()==="content-type");const disposition=headers.find(h=>h.name.toLowerCase()==="content-disposition");if(!disposition||!/^attachment/i.test(disposition.value||""))return;const mime=(mimeHeader?.value||"").split(";")[0].trim();if(!MEDIA_MIME.test(mime)&&!mediaUrl(details.url))return;return {responseHeaders:headers.filter(h=>h.name.toLowerCase()!=="content-disposition")};},{urls:["<all_urls>"]},["blocking","responseHeaders"]);}catch(e){console.warn("Response header override unavailable:",e);}
}
