document.addEventListener("click", (event) => {
  const button = event.target.closest(".publication-content button[aria-controls]");
  if (!button) return;
  const opening = button.getAttribute("aria-expanded") === "false";
  for (const toggle of button.closest(".publication-content").querySelectorAll("button[aria-controls]")) {
    const panel = document.getElementById(toggle.getAttribute("aria-controls"));
    const expanded = opening && toggle === button;
    toggle.setAttribute("aria-expanded", String(expanded));
    panel.hidden = !expanded;
  }
});

$(document).ready(function () {
  $("a").removeClass("waves-effect waves-light");

  // bootstrap-toc
  if ($("#toc-sidebar").length) {
    // remove related publications years from the TOC
    $(".publications h2").each(function () {
      $(this).attr("data-toc-skip", "");
    });
    var navSelector = "#toc-sidebar";
    var $myNav = $(navSelector);
    const source = document.querySelector(".post-original .reading-prose");
    Toc.init(source ? { $nav: $myNav, $scope: $(source) } : $myNav);
    $("body").scrollspy({
      target: navSelector,
    });
  }

  // add css to jupyter notebooks
  const cssLink = document.createElement("link");
  cssLink.href = "../css/jupyter.css";
  cssLink.rel = "stylesheet";
  cssLink.type = "text/css";

  let jupyterTheme = determineComputedTheme();

  $(".jupyter-notebook-iframe-container iframe").each(function () {
    $(this).contents().find("head").append(cssLink);

    if (jupyterTheme == "dark") {
      $(this).bind("load", function () {
        $(this).contents().find("body").attr({
          "data-jp-theme-light": "false",
          "data-jp-theme-name": "JupyterLab Dark",
        });
      });
    }
  });

  // trigger popovers
  $('[data-toggle="popover"]').popover({
    trigger: "hover",
  });
});
