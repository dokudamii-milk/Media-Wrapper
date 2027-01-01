const api = typeof browser !== "undefined" ? browser : chrome;
const $ = id => document.getElementById(id);
const valid = value => { try { const u = new URL(value); return ["http:","https:"].includes(u.protocol); } catch { return false; } };

async function init() {
  try {
    const data = await api.storage.local.get({autoIntercept:false, excludedHosts:[], urlHistory:[]});
    $("auto").checked = !!data.autoIntercept;
    $("excludedHosts").value = Array.isArray(data.excludedHosts) ? data.excludedHosts.join("\n") : "";
    const recent = Array.isArray(data.urlHistory) ? data.urlHistory[0] : null;
    if (recent && valid(recent.url)) {
      $("lastUsed").hidden = false;
      $("playLast").textContent = recent.title || recent.url;
      $("playLast").title = recent.url;
      $("playLast").onclick = () => openPlayer(recent.url, recent.title || "");
    }
    $("url").focus();
  } catch (error) { $("status").textContent = "Could not load settings: " + error.message; }
}
async function openPlayer(url = "", title = "") {
  if (url && !valid(url)) { $("status").textContent = "Enter a valid HTTP(S) media URL."; return; }
  try {
    const params = new URLSearchParams();
    if (url) params.set("url", url);
    if (title) params.set("title", title);
    await api.tabs.create({url:api.runtime.getURL("player.html") + (params.size ? "?" + params.toString() : "")});
    window.close();
  } catch (error) { $("status").textContent = "Could not open player: " + error.message; }
}
$("auto").addEventListener("change", () => api.storage.local.set({autoIntercept:$("auto").checked}));
$("playForm").addEventListener("submit", event => { event.preventDefault(); openPlayer($("url").value.trim()); });
$("open").addEventListener("click", () => openPlayer());
$("saveSites").addEventListener("click", async () => {
  const hosts = $("excludedHosts").value.split(/[\r\n,]+/).map(value => value.trim().toLowerCase())
    .filter(Boolean).map(value => value.replace(/^https?:\/\//, "").split(/[/:]/)[0])
    .filter(value => /^[a-z0-9.-]+$/.test(value) && !value.startsWith(".") && !value.endsWith("."));
  const unique = [...new Set(hosts)];
  await api.storage.local.set({excludedHosts:unique});
  $("excludedHosts").value = unique.join("\n");
  $("status").textContent = "Saved " + unique.length + " excluded site(s).";
});
init();