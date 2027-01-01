const api=typeof browser!=="undefined"?browser:chrome;
document.addEventListener("contextmenu",event=>{
  const path=typeof event.composedPath==="function"?event.composedPath():[event.target];
  let link=null;
  for(const node of path){if(node instanceof Element){const found=node.closest("a[href]");if(found){link=found;break;}}}
  if(!link)return;
  const url=link.href;
  if(!/^https?:/i.test(url))return;
  const image=link.querySelector("img[alt]");
  const title=(link.getAttribute("title")||link.getAttribute("aria-label")||link.innerText||image?.alt||"").replace(/\s+/g," ").trim().slice(0,500);
  if(title)api.runtime.sendMessage({type:"msw-link-title",url,title}).catch(()=>{});
},true);
