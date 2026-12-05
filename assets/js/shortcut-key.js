const searchShortcut = document.querySelector("[data-search-shortcut]");
if (searchShortcut && /Mac/i.test(navigator.platform)) searchShortcut.hidden = true;
