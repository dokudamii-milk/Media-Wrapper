const api = typeof browser !== "undefined" ? browser : chrome;

function clean(value) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, 500);
}
function sourceOf(element) {
  if (!(element instanceof Element)) return "";
  if (element instanceof HTMLVideoElement || element instanceof HTMLAudioElement) {
    return element.currentSrc || element.src || element.querySelector("source[src]")?.src || "";
  }
  return "";
}
function describe(element) {
  if (!(element instanceof Element)) return "";
  const figureCaption = element.closest("figure")?.querySelector("figcaption")?.textContent;
  const imageAlt = element.querySelector("img[alt]")?.alt;
  return clean(element.getAttribute("aria-label") || element.getAttribute("title") ||
    figureCaption || imageAlt || element.innerText);
}
document.addEventListener("contextmenu", event => {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [event.target];
  let link = null, media = null;
  for (const node of path) {
    if (!(node instanceof Element)) continue;
    if (!media && (node instanceof HTMLVideoElement || node instanceof HTMLAudioElement)) media = node;
    if (!link) link = node.closest("a[href]");
  }
  let url = media ? sourceOf(media) : "";
  let title = media ? describe(media) : "";
  if (!url && link) { url = link.href; title = describe(link); }
  if (!/^https?:/i.test(url)) return;
  title = title || clean(document.querySelector('meta[property="og:title"]')?.content) ||
    clean(document.querySelector('meta[name="twitter:title"]')?.content) || clean(document.title);
  api.runtime.sendMessage({type:"msw-context-target", url, title}).catch(() => {});
}, true);