import { highlightSearchTerm } from "./highlight-search-term.js";

const catalogue = document.querySelector("[data-publication-catalogue]");
const filters = catalogue?.querySelector("[data-publication-filters]");

if (filters) {
  const field = filters.querySelector("#bibsearch");
  const year = filters.querySelector("#publication-year");
  const reset = filters.querySelector("#publication-reset");
  const empty = filters.querySelector("#bibsearch-empty");
  const total = catalogue.querySelector("[data-publication-total]");
  const countUnit = catalogue.querySelector("[data-publication-count-unit]");
  const scopeButtons = Array.from(filters.querySelectorAll("[data-publication-scope]"));
  const topicButtons = Array.from(filters.querySelectorAll("[data-publication-topic]"));
  const labels = Array.from(filters.querySelectorAll("[data-label-zh]"), (element) => ({
    element,
    english: element.getAttribute("aria-label"),
  }));
  labels.push({ element: filters, english: filters.getAttribute("aria-label") });

  const normalize = (text) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  const paperFields = ".title, .paper-translation, .author, .periodical, .paper-status, .paper-labels, .paper-extra-topics .paper-topic";
  const papers = Array.from(catalogue.querySelectorAll("[data-publication]"), (record) => {
    const { year, selected, researchArea } = record.dataset;
    // Index both languages and all topics, including those displayed in the disclosure.
    const fields = Array.from(record.querySelectorAll(paperFields), (node) => node.textContent);
    return {
      row: record.closest("li"),
      year,
      selected: selected === "true",
      topic: researchArea,
      text: normalize([year, researchArea, ...fields].join(" ")),
    };
  });
  const yearLists = catalogue.querySelectorAll(".paper-list > ol.bibliography");

  let scope = "all";
  let topic = "";

  const topics = new Set(papers.map((paper) => paper.topic));
  for (const button of topicButtons) {
    button.hidden = !topics.has(button.dataset.publicationTopic);
  }
  filters.querySelector("[data-publication-topics]").hidden = topicButtons.every((button) => button.hidden);
  const years = [...new Set(papers.map((paper) => paper.year).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  for (const value of years) {
    year.add(new Option(value, value));
  }
  year.hidden = years.length === 0;

  function updateLanguage() {
    const chinese = document.documentElement.matches(":lang(zh)");
    for (const { element, english } of labels) {
      element.setAttribute("aria-label", chinese ? element.dataset.labelZh : english);
    }
    field.placeholder = chinese ? "搜索论文…" : "Search publications…";
    year.options[0].textContent = chinese ? "全部年份" : "All years";
    empty.textContent = empty.hidden ? "" : chinese ? "没有找到匹配的论文。" : "No matching publications.";
  }

  function filterPapers() {
    const query = normalize(field.value);
    const terms = query ? query.split(" ") : [];
    let visibleCount = 0;
    for (const paper of papers) {
      const visible =
        (scope === "all" || paper.selected) &&
        (!topic || topic === paper.topic) &&
        (!year.value || year.value === paper.year) &&
        terms.every((term) => paper.text.includes(term));
      paper.row.hidden = !visible;
      if (visible) visibleCount += 1;
    }
    for (const list of yearLists) {
      const emptyYear = !list.querySelector(":scope > li:not([hidden])");
      list.hidden = emptyYear;
      list.previousElementSibling.hidden = emptyYear;
    }
    for (const button of scopeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.publicationScope === scope));
    }
    for (const button of topicButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.publicationTopic === topic));
    }

    const hasFilters = Boolean(query || scope !== "all" || topic || year.value);
    reset.hidden = !hasFilters;
    empty.hidden = !hasFilters || visibleCount !== 0;
    if (total.textContent !== String(visibleCount)) {
      total.textContent = visibleCount;
      countUnit.textContent = visibleCount === 1 ? "publication" : "publications";
    }
    updateLanguage();

    if (window.CSS?.highlights) {
      highlightSearchTerm({ search: query, selector: "[data-publication-catalogue] .paper-list > ol > li:not([hidden])" });
    }
  }

  function setDefaults() {
    field.value = "";
    year.value = "";
    scope = "all";
    topic = "";
  }

  function readFragment() {
    const fragment = location.hash.slice(1);
    try {
      return decodeURIComponent(fragment);
    } catch {
      // Keep malformed percent escapes searchable as literal text.
      return fragment;
    }
  }

  function applyFragment() {
    const fragment = readFragment();
    const target = document.getElementById(fragment);
    field.value = target ? "" : fragment;
    filterPapers();

    if (target?.closest("[data-publication]")?.closest("li")?.hidden) {
      setDefaults();
      filterPapers();
      target.scrollIntoView();
    }
  }

  for (const button of scopeButtons) {
    button.addEventListener("click", () => {
      scope = button.dataset.publicationScope;
      filterPapers();
    });
  }
  for (const button of topicButtons) {
    button.addEventListener("click", () => {
      const value = button.dataset.publicationTopic;
      topic = topic === value ? "" : value;
      filterPapers();
    });
  }
  field.addEventListener("input", filterPapers);
  year.addEventListener("change", filterPapers);
  reset.addEventListener("click", () => {
    setDefaults();
    if (location.hash && !document.getElementById(readFragment())) {
      history.replaceState(history.state, "", location.pathname + location.search);
    }
    filterPapers();
    field.focus();
  });
  document.addEventListener("site-language-change", updateLanguage);
  window.addEventListener("hashchange", applyFragment);
  applyFragment();
  filters.hidden = false;
}
