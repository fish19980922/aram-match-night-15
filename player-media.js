"use strict";

const layoutVersion = new URL(document.currentScript.src).searchParams.get("v");

function releaseUrl(href) {
  const url = new URL(href, document.baseURI);
  if (layoutVersion && (url.protocol === "https:" || url.protocol === "http:")) {
    url.searchParams.set("v", layoutVersion);
  }
  return url.href;
}

// Tags verified against the December 23 WeGame recording.
const wegamePortraitTags = new Set(["20672", "35088", "42363", "45727", "67048", "73728", "81702", "82278", "83574", "89459"]);

function summonerAvatar(name, tag) {
  const badge = document.createElement("span");
  badge.className = "summoner-avatar";
  badge.setAttribute("aria-hidden", "true");
  badge.dataset.initial = Array.from(name)[0].toUpperCase();
  badge.title = "昵称首字";
  if (wegamePortraitTags.has(String(tag))) {
    const image = document.createElement("img");
    image.alt = "";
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
  for (const link of document.querySelectorAll(".section-nav a, #invalid a, a[data-avatar-tag]")) {
    link.href = releaseUrl(link.href);
  }
  for (const link of document.querySelectorAll("a[data-avatar-tag]")) {
    link.prepend(summonerAvatar(link.textContent, link.dataset.avatarTag));
  }
});
