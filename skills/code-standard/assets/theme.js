// theme.js v1 — house theme switch (code-standard skill). Classic script in <head>:
//   <script src="lib/theme.js"></script>
// It applies the saved choice before the first paint (no flash), then any button with
// data-theme-toggle flips light/dark. The key "theme" is shared by every app on the
// origin, so one choice carries across them. A file, not inline: the CSP allows no inline.
(function () {
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem("theme");
    if (saved) root.dataset.theme = saved;
  } catch (e) { /* storage blocked: follow the OS */ }

  document.addEventListener("DOMContentLoaded", () => {
    for (const button of document.querySelectorAll("[data-theme-toggle]")) {
      button.addEventListener("click", () => {
        const dark = root.dataset.theme
          ? root.dataset.theme === "dark"
          : matchMedia("(prefers-color-scheme: dark)").matches;
        root.dataset.theme = dark ? "light" : "dark";
        try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* this page only */ }
      });
    }
  });
})();
