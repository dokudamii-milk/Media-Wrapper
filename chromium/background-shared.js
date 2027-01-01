const api = typeof browser !== "undefined" ? browser : chrome;
const PLAYER=api.runtime.getURL("player.html");
const playerUrl=url=>PLAYER+"?url="+encodeURIComponent(url);
api.runtime.onInstalled.addListener(()=>{api.contextMenus.removeAll(()=>api.contextMenus.create({id:"msw-play-link",title:"Play Link in Media Wrapper",contexts:["link"]}));});
api.contextMenus.onClicked.addListener(info=>{if(info.menuItemId==="msw-play-link"&&info.linkUrl)api.tabs.create({url:playerUrl(info.linkUrl)});});
