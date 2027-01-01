const api=typeof browser!=="undefined"?browser:chrome;

function clean(value){
  return String(value||"").replace(/\\s+/g," ").trim().slice(0,500);
}
function mediaSource(element){
  if(!(element instanceof Element))return "";
  if(element instanceof HTMLVideoElement||element instanceof HTMLAudioElement){
    if(element.currentSrc)return element.currentSrc;
    if(element.src)return element.src;
    const source=element.querySelector("source[src]");
    return source?.src||"";
  }
  return "";
}
function nearestText(element){
  if(!(element instanceof Element))return "";
  const caption=element.closest("figure")?.querySelector("figcaption");
  return clean(element.getAttribute("aria-label")||element.getAttribute("title")||
    caption?.textContent||element.closest("[aria-label]")?.getAttribute("aria-label")||"");
}
document.addEventListener("contextmenu",event=>{
  const path=typeof event.composedPath==="function"?event.composedPath():[event.target];
  let link=null,media=null;
  for(const node of path){
    if(!(node instanceof Element))continue;
    if(!media&&(node instanceof HTMLVideoElement||node instanceof HTMLAudioElement))media=node;
    if(!link){const found=node.closest("a[href]");if(found)link=found;}
  }

  let url="",title="";
  if(media){
    url=mediaSource(media);
    title=nearestText(media)||clean(media.getAttribute("aria-label")||media.getAttribute("title"));
  }
  if(!url&&link){
    url=link.href;
    const image=link.querySelector("img[alt]");
    title=clean(link.getAttribute("title")||link.getAttribute("aria-label")||
      link.innerText||image?.alt||nearestText(link));
  }
  if(!/^https?:/i.test(url))return;
  title=title||clean(document.querySelector('meta[property="og:title"]')?.content)||
    clean(document.querySelector('meta[name="twitter:title"]')?.content)||clean(document.title);
  api.runtime.sendMessage({type:"msw-context-target",url,title}).catch(()=>{});
},true);
