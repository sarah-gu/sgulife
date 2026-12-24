"use client";

function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  // Switching back to the device's current appearance restores automatic changes.
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  try {
    if (next === system) localStorage.removeItem("theme");
    else localStorage.setItem("theme", next);
  } catch {
    // The theme still works on this page when storage is blocked.
  }
}

export default function ThemeToggle() {
  return (
    <button type="button" className="theme-toggle" onClick={toggleTheme}>
      <span className="to-light" title="Switch to light mode">
        <span className="sr-only">Switch to light mode</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
        </svg>
      </span>
      <span className="to-dark" title="Switch to dark mode">
        <span className="sr-only">Switch to dark mode</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.8 14.2A9 9 0 0 1 9.8 3.2a9 9 0 1 0 11 11Z" />
        </svg>
      </span>
    </button>
  );
}
