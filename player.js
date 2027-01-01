const api=typeof browser!=="undefined"?browser:chrome;
const $=id=>document.getElementById(id);
const media=$("media");
let history=[],compact=false,currentUrl="";
const valid=url=>{try{const u=new URL(url);return ["http:","https:"].includes(u.protocol);}catch{return false;}};
async function saveHistory(){await api.storage.local.set({urlHistory:history});renderHistory();}
function renderHistory(){
 const list=$("historyList");list.replaceChildren();
 history.forEach((url,index)=>{
  const row=document.createElement("div");row.className="history-item";
  const value=document.createElement("button");value.type="button";value.className="history-url";value.textContent=url;value.title=url;value.onclick=()=>playUrl(url);
  const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.title="Remove URL from history";remove.onclick=()=>removeHistory(index);
  row.append(value,remove);list.append(row);
 });
 $("emptyHistory").hidden=history.length>0;
}
async function addHistory(url){
 if(!valid(url)){$("error").textContent="Please enter a valid HTTP(S) URL.";return false;}
 history=[url,...history.filter(item=>item!==url)].slice(0,100);
 await saveHistory();return true;
}
async function removeHistory(index){history.splice(index,1);await saveHistory();}
async function playUrl(url){
 if(!valid(url)){$("error").textContent="Please enter a valid HTTP(S) URL.";return;}
 currentUrl=url;$("urlInput").value=url;$("audioTitle").textContent="";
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
$("playerTab").onclick=()=>showTab("player");
$("historyTab").onclick=()=>showTab("history");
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
 history=Array.isArray(data.urlHistory)?data.urlHistory.filter(valid).slice(0,100):[];
 renderHistory();
 const incoming=new URLSearchParams(location.search).get("url");
 if(incoming){if(await addHistory(incoming))await playUrl(incoming);}
})();