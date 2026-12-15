(() => {
  const switcher = document.querySelector(".home-language");
  const translations = JSON.parse(document.getElementById("home-translations").textContent);
  const preferenceKey = "homepage-language";
  const buttons = switcher.querySelectorAll("[data-language]");
  const copyStatus = document.getElementById("email-copy-status");

  const localizedTitle = document.querySelector("title[data-title-zh]");
  const englishTitle = document.title;
  const original = document.querySelector("details[data-original-language]");
  const projectNotes = document.querySelector("details.project-notes");
  if (projectNotes && location.hash.length > 1) {
    const hashTarget = document.getElementById(location.hash.slice(1));
    if (hashTarget && projectNotes.contains(hashTarget)) projectNotes.open = true;
  }

  function savedLanguage() {
    try {
      return localStorage.getItem(preferenceKey) === "zh" ? "zh" : "en";
    } catch {
      return document.documentElement.lang.startsWith("zh") ? "zh" : "en";
    }
  }

  function applyLanguage(language) {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    if (localizedTitle) document.title = language === "zh" ? localizedTitle.dataset.titleZh : englishTitle;
    if (original) {
      const target = document.getElementById(location.hash.slice(1));
      original.open = original.dataset.originalLanguage === language || (target !== null && original.contains(target));
    }
    if (copyStatus) copyStatus.textContent = "";
    for (const image of document.querySelectorAll("img[data-alt-zh]")) {
      image.alt = language === "zh" ? image.dataset.altZh : image.dataset.altEn;
    }
    for (const node of document.querySelectorAll("[data-home-label]")) {
      node.setAttribute("aria-label", translations[node.dataset.homeLabel][language]);
    }
    for (const node of document.querySelectorAll("[data-home-title]")) {
      node.title = translations[node.dataset.homeTitle][language];
    }
    for (const node of document.querySelectorAll("[data-home-placeholder]")) {
      node.setAttribute("placeholder", translations[node.dataset.homePlaceholder][language]);
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
    }
    document.dispatchEvent(new CustomEvent("site-language-change", { detail: language }));
  }

  applyLanguage(savedLanguage());
  function restoreLanguage() {
    const language = savedLanguage();
    if (!document.documentElement.lang.startsWith(language)) applyLanguage(language);
  }
  window.addEventListener("pageshow", restoreLanguage);
  window.addEventListener("storage", (event) => {
    if (event.key === preferenceKey || event.key === null) restoreLanguage();
  });

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const language = button.dataset.language;
      if (document.documentElement.lang.startsWith(language)) return;
      const anchor = document.getElementById(location.hash.slice(1));
      const previousTop = anchor?.getBoundingClientRect().top;
      applyLanguage(language);
      if (previousTop >= 0 && previousTop < window.innerHeight && window.scrollY > 0) {
        window.scrollBy({ top: anchor.getBoundingClientRect().top - previousTop, behavior: "instant" });
      }
      try {
        localStorage.setItem(preferenceKey, language);
      } catch {
        // Keep the user's choice for this visit when it cannot be saved.
      }
    });
  }
  switcher.hidden = false;

  if (navigator.clipboard?.writeText && copyStatus) {
    for (const button of document.querySelectorAll("[data-copy-email]")) {
      button.addEventListener("click", async () => {
        copyStatus.textContent = "";
        const language = document.documentElement.lang === "zh-CN" ? "zh" : "en";
        let message;
        try {
          await navigator.clipboard.writeText(button.dataset.copyEmail);
          message = translations.copied[language];
        } catch {
          message = translations.copy_failed[language];
        }
        if (language === (document.documentElement.lang === "zh-CN" ? "zh" : "en")) copyStatus.textContent = message;
      });
      button.hidden = false;
    }
  }
})();
