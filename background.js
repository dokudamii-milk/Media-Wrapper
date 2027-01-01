const api = typeof browser !== "undefined" ? browser : chrome;
const EXTENSIONS = /\\.(wav|mp3|flac|ogg|opus|m4a|aac|wma|mp4|webm|mkv|mov|avi|ogv|m3u8)(?:$|[?#])/i;
const MEDIA_MIME = /^(audio|video)\\//i;
const PLAYER = api.runtime.getURL("player.html");
let autoIntercept = false;

api.storage.local.get({autoIntercept:false}).then(value=>{autoIntercept=!!value.autoIntercept;});
api.storage.onChanged.addListener((changes,area)=>{
  if(area==="local"&&changes.autoIntercept)autoIntercept=!!changes.autoIntercept.newValue;
});

function playerUrl(url="",title=""){
  return PLAYER+(url?"?url="+encodeURIComponent(url)+(title?"&title="+encodeURIComponent(title):""):"");
}
function validHttpUrl(value){
  try{const u=new URL(String(value||"").trim());return (u.protocol==="http:"||u.protocol==="https:")?u.href:"";}
  catch{return "";}
}
function titleFor(url){
  try{
    const u=new URL(url);
    let value="";
    for(const key of ["f","filename","file","name","title"]){value=u.searchParams.get(key)||"";if(value)break;}
    if(!value)value=u.pathname.split("/").filter(Boolean).pop()||"";
    try{value=decodeURIComponent(value);}catch{}
    value=value.replace(/\\.[a-z0-9]{1,8}$/i,"").replace(/[._-]+/g," ").replace(/\\s+/g," ")
      .replace(/^download(?:ing)?\\b[\\s:|_-]*/i,"").replace(/[\\s:|_-]*download(?:ing)?$/i,"").trim();
    return value||u.hostname;
  }catch{return "Media";}
}

const contextTitles=new Map();
api.runtime.onMessage.addListener((message,sender)=>{
  if(message?.type!=="msw-context-target"||!sender.tab||typeof message.url!=="string")return;
  const url=validHttpUrl(message.url);
  if(!url)return;
  const key=sender.tab.id+":"+sender.frameId+":"+url;
  contextTitles.set(key,{title:String(message.title||"").replace(/\\s+/g," ").trim().slice(0,500),time:Date.now()});
  for(const [k,v] of contextTitles)if(Date.now()-v.time>15000)contextTitles.delete(k);
});

async function setupContextMenus(){
  if(!api.contextMenus)return;
  try{
    await api.contextMenus.removeAll();
    await api.contextMenus.create({
      id:"msw-play-link",
      title:"Play in Media Stream Wrapper",
      contexts:["link","audio","video","selection"]
    });
  }catch(error){console.warn("Could not register Media Wrapper context menu:",error);}
}
api.runtime.onInstalled.addListener(setupContextMenus);
api.runtime.onStartup?.addListener(setupContextMenus);

if(api.contextMenus){
  api.contextMenus.onClicked.addListener((info,tab)=>{
    if(info.menuItemId!=="msw-play-link")return;
    const raw=info.linkUrl||info.srcUrl||info.selectionText||"";
    const url=validHttpUrl(raw);
    if(!url)return;
    const frameId=Number.isInteger(info.frameId)?info.frameId:0;
    const key=(tab?.id??-1)+":"+frameId+":"+url;
    const item=contextTitles.get(key);
    contextTitles.delete(key);
    const title=item?.title||titleFor(url);
    api.tabs.create({url:playerUrl(url,title)});
  });
}

api.commands?.onCommand.addListener(command=>{
  if(command==="open-media-player")api.tabs.create({url:playerUrl()});
});

function isPlayerRequest(details){
  const base=api.runtime.getURL("");
  return !!(details.documentUrl&&details.documentUrl.startsWith(base))||!!(details.originUrl&&details.originUrl.startsWith(base));
}
function mediaUrl(url){
  try{const u=new URL(url);return EXTENSIONS.test(u.pathname+u.search);}
  catch{return false;}
}
if(api.webRequest){
  try{
    api.webRequest.onBeforeRequest.addListener(details=>{
      if(!autoIntercept||details.tabId<0||details.type!=="main_frame"||isPlayerRequest(details)||!mediaUrl(details.url))return;
      return {redirectUrl:playerUrl(details.url,titleFor(details.url))};
    },{urls:["<all_urls>"],types:["main_frame"]},["blocking"]);
  }catch(e){console.warn("Blocking navigation interception unavailable:",e);}
  try{
    api.webRequest.onHeadersReceived.addListener(details=>{
      if(!isPlayerRequest(details))return;
      const headers=details.responseHeaders||[];
      const mimeHeader=headers.find(h=>h.name.toLowerCase()==="content-type");
      const disposition=headers.find(h=>h.name.toLowerCase()==="content-disposition");
      if(!disposition||!/^attachment/i.test(disposition.value||""))return;
      const mime=(mimeHeader?.value||"").split(";")[0].trim();
      if(!MEDIA_MIME.test(mime)&&!mediaUrl(details.url))return;
      return {responseHeaders:headers.filter(h=>h.name.toLowerCase()!=="content-disposition")};
    },{urls:["<all_urls>"]},["blocking","responseHeaders"]);
  }catch(e){console.warn("Response header override unavailable:",e);}
}
