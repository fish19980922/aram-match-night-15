"use strict";

// Tags verified against the December 23 WeGame recording.
const wegamePortraitTags = new Set(["20672", "35088", "42363", "45727", "67048", "73728", "81702", "82278", "83574", "89459"]);
const wegameCareerTags = new Set(["13948", "20672", "35088", "42363", "45727", "55366", "63576", "67048", "73467", "73728", "81702", "89459"]);

function summonerAvatar(name, tag) {
  const badge = document.createElement("span");
  badge.className = "summoner-avatar";
  badge.setAttribute("aria-hidden", "true");
  badge.dataset.initial = Array.from(name)[0].toUpperCase();
  badge.title = "昵称首字";
  if (wegamePortraitTags.has(String(tag))) {
    const image = document.createElement("img");
    image.alt = "";
    image.width = image.height = 64;
    image.addEventListener("error", () => {
      image.remove();
      badge.title = "昵称首字";
    }, {once: true});
    image.src = "avatar-" + tag + ".webp";
    badge.title = "WeGame 召唤师头像";
    badge.append(image);
  }
  return badge;
}

document.addEventListener("DOMContentLoaded", () => {
  for (const link of document.querySelectorAll("a[data-avatar-tag]")) {
    link.prepend(summonerAvatar(link.textContent, link.dataset.avatarTag));
  }
});
