import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = file => fs.readFileSync(path.join(root,file),"utf8");
const manifest = JSON.parse(read("manifest.json"));

assert.equal(manifest.manifest_version,3);
assert.ok(manifest.background?.scripts?.includes("background.js"));
for (const file of manifest.background.scripts) assert.ok(fs.existsSync(path.join(root,file)),`Missing background file: ${file}`);
for (const script of manifest.content_scripts || []) {
  for (const file of script.js || []) assert.ok(fs.existsSync(path.join(root,file)),`Missing content script: ${file}`);
}
for (const file of ["popup.html","popup.js","player.html","player.js","styles.css","link-title.js"]) {
  assert.ok(fs.existsSync(path.join(root,file)),`Missing required file: ${file}`);
}
assert.ok(manifest.commands?.["open-media-player"],"Keyboard shortcut command is missing");

const popup = read("popup.html");
for (const id of ["auto","url","playForm","open","excludedHosts","saveSites","lastUsed","playLast"]) {
  assert.ok(popup.includes(`id="${id}"`),`Popup is missing #${id}`);
}
const player = read("player.html");
for (const id of ["urlForm","urlInput","media","seek","volume","speed","fullscreen","pip","historyList","error","message"]) {
  assert.ok(player.includes(`id="${id}"`),`Player is missing #${id}`);
}
console.log("Media Stream Wrapper smoke checks passed.");
