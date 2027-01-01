const api=typeof browser!=="undefined"?browser:chrome;
const $=id=>document.getElementById(id);
async function init(){const s=await api.storage.local.get({autoIntercept:false});$("auto").checked=s.autoIntercept;}
$("auto").addEventListener("change",()=>api.storage.local.set({autoIntercept:$("auto").checked}));
function openPlayer(url){api.tabs.create({url:api.runtime.getURL("player.html")+(url?"?url="+encodeURIComponent(url):"")});}
$("playForm").addEventListener("submit",e=>{e.preventDefault();openPlayer($("url").value.trim());});
$("open").addEventListener("click",()=>openPlayer());init();