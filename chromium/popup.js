const api=typeof browser!=="undefined"?browser:chrome;
const $=id=>document.getElementById(id);
async function init(){const s=await api.storage.local.get({autoIntercept:false});$("auto").checked=s.autoIntercept;}
$("auto").addEventListener("change",()=>api.storage.local.set({autoIntercept:$("auto").checked}));
function openPlayer(url){api.tabs.create({url:api.runtime.getURL("player.html")+(url?"?url="+encodeURIComponent(url):"")});}
$("playForm").addEventListener("submit",e=>{e.preventDefault();openPlayer($("url").value.trim());});
$("add").addEventListener("click",async()=>{const url=$("url").value.trim();if(!url)return $("status").textContent="Enter a URL first.";try{new URL(url);const {queue=[]}=await api.storage.local.get({queue:[]});queue.push({url,title:url});await api.storage.local.set({queue});$("status").textContent="Added to queue."; }catch{$("status").textContent="Enter a valid URL."; }});
$("open").addEventListener("click",()=>openPlayer());init();