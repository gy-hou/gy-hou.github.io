import { highlightSearchTerm } from "./highlight-search-term.js";

document.addEventListener("DOMContentLoaded", () => {
  const field = document.getElementById("bibsearch");
  const empty = document.getElementById("bibsearch-empty");
  const normalize = (text) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

  function updateEmptyMessage() {
    const message = document.documentElement.matches(":lang(zh)") ? "没有找到匹配的论文。" : "No matching publications.";
    empty.textContent = empty.hidden ? "" : message;
  }

  const groups = Array.from(document.querySelectorAll(".paper-list > ol.bibliography"), (list) => {
    const heading = list.previousElementSibling;
    const year = heading?.matches("h2.bibliography") ? heading : null;
    const items = Array.from(list.children, (item) => ({
      item,
      // Include both languages even when the reader is looking at one of them.
      text: normalize((year?.textContent ?? "") + " " + item.textContent),
    }));
    return { list, year, items };
  });

  const filter = (query) => {
    const term = normalize(query);
    const words = term.split(" ");
    if (window.CSS?.highlights) highlightSearchTerm({ search: term, selector: ".paper-list li" });
    let anyMatch = false;
    for (const { list, year, items } of groups) {
      let groupMatches = false;
      for (const { item, text } of items) {
        const visible = words.every((word) => text.includes(word));
        item.classList.toggle("unloaded", !visible);
        if (visible) groupMatches = true;
      }
      list.classList.toggle("unloaded", !groupMatches);
      year?.classList.toggle("unloaded", !groupMatches);
      if (groupMatches) anyMatch = true;
    }
    empty.hidden = !term || anyMatch;
    updateEmptyMessage();
  };

  const readFragment = () => {
    let fragment = location.hash.slice(1);
    try {
      fragment = decodeURIComponent(fragment);
    } catch {
      // A literal percent sign is also a valid search term.
    }
    field.value = document.getElementById(fragment) ? "" : fragment;
    filter(field.value);
  };

  field.addEventListener("input", () => filter(field.value));
  document.addEventListener("site-language-change", updateEmptyMessage);
  window.addEventListener("hashchange", readFragment);
  readFragment();
});
