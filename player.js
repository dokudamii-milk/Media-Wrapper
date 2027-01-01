const api=typeof browser!=="undefined"?browser:chrome;
const $=id=>document.getElementById(id);
const media=$("media");
let history=[],compact=false,currentUrl="";
const valid=url=>{try{const u=new URL(url);return ["http:","https:"].includes(u.protocol);}catch{return false;}};
function titleFor(url){
 try{
  const u=new URL(url);const segment=decodeURIComponent(u.pathname.split("/").filter(Boolean).pop()||"");
  if(segment){const title=segment.replace(/\.[a-z0-9]{1,8}$/i,"").replace(/[._-]+/g," ").trim();return title||segment;}
  return u.hostname;
 }catch{return url;}
}
async function saveHistory(){await api.storage.local.set({urlHistory:history});renderHistory();}
function renderHistory(){
 const list=$("historyList");list.replaceChildren();
 history.forEach((item,index)=>{
  const row=document.createElement("div");row.className="history-item";
  const value=document.createElement("button");value.type="button";value.className="history-url";value.textContent=item.title;value.title=item.title;value.onclick=()=>playUrl(item.url);
  const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.title="Remove from history";remove.onclick=()=>removeHistory(index);
  row.append(value,remove);list.append(row);
 });
 $("emptyHistory").hidden=history.length>0;
}
async function addHistory(url){
 if(!valid(url)){$("error").textContent="Please enter a valid HTTP(S) URL.";return false;}
 history=[{url,title:titleFor(url)},...history.filter(item=>item.url!==url)].slice(0,100);
 await saveHistory();return true;
}
async function removeHistory(index){history.splice(index,1);await saveHistory();}
async function playUrl(url){
 if(!valid(url)){$("error").textContent="Please enter a valid HTTP(S) URL.";return;}
 currentUrl=url;$("urlInput").value=url;$("audioTitle").textContent=titleFor(url);
 $("error").textContent="";$("message").textContent="Loading media…";
 media.src=url;media.load();showTab("player");
 try{await media.play();}catch(e){$("message").textContent="Press Play if autoplay was blocked.";}
}
function showTab(tab){
 const isHistory=tab==="history";
 $("playerPanel").hidden=isHistory;$("historyPanel").hidden=!isHistory;
 $("playerTab").classList.toggle("active",!isHistory);$("historyTab").classList.toggle("active",isHistory);
 $("playerTab").setAttribute("aria-selected",String(!isHistory));$("historyTab").setAttribute("aria-selected",String(isHistory));
}
$("urlForm").onsubmit=async e=>{e.preventDefault();const url=$("urlInput").value.trim();if(await addHistory(url))await playUrl(url);};
$("playerTab").onclick=()=>showTab("player");$("historyTab").onclick=()=>showTab("history");
$("speed").onchange=()=>media.playbackRate=Number($("speed").value);
$("mode").onclick=()=>{compact=!compact;$("stage").classList.toggle("audio",compact);$("mode").textContent=compact?"Switch to Video Mode":"Switch to Compact Audio Mode";};
$("clearHistory").onclick=async()=>{history=[];await saveHistory();};
$("copy").onclick=async()=>{if(!currentUrl)return;$("message").textContent="";try{await navigator.clipboard.writeText(currentUrl);$("message").textContent="URL copied. Open it in VLC or mpv.";}catch{$("message").textContent=currentUrl;}};
media.onerror=()=>{$("error").textContent="Playback failed. The link may have expired, require cookies/authentication, block cross-origin media access, or use an unsupported codec/container. Try Copy URL for VLC / mpv.";};
media.onloadedmetadata=()=>{$("message").textContent="Media loaded.";};
document.addEventListener("keydown",e=>{
 if(["INPUT","SELECT","TEXTAREA"].includes(document.activeElement.tagName))return;
 if(e.code==="Space"){e.preventDefault();media.paused?media.play():media.pause();}
 else if(e.key==="ArrowLeft")media.currentTime=Math.max(0,media.currentTime-5);
 else if(e.key==="ArrowRight")media.currentTime=Math.min(media.duration||Infinity,media.currentTime+5);
});
(async()=>{
 const data=await api.storage.local.get({urlHistory:[]});
 history=Array.isArray(data.urlHistory)?data.urlHistory.map(item=>{
  if(typeof item==="string")return {url:item,title:titleFor(item)};
  if(item&&typeof item.url==="string")return {url:item.url,title:typeof item.title==="string"&&item.title?item.title:titleFor(item.url)};
  return null;
 }).filter(item=>item&&valid(item.url)).slice(0,100):[];
 await saveHistory();
 const incoming=new URLSearchParams(location.search).get("url");
 if(incoming){if(await addHistory(incoming))await playUrl(incoming);}
})();