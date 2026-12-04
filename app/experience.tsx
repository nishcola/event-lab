"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const themeKey = "event-lab:theme";

function readTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribeTheme(listener: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const sync = () => {
    let preference: string | null = null;
    try { preference = localStorage.getItem(themeKey); } catch { /* Theme still works for this session. */ }
    document.documentElement.dataset.theme = preference === "dark" || preference === "light"
      ? preference : media.matches ? "dark" : "light";
    listener();
  };
  window.addEventListener("storage", sync);
  window.addEventListener("eventlab:theme", listener);
  media.addEventListener("change", sync);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener("eventlab:theme", listener);
    media.removeEventListener("change", sync);
  };
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light");
  return <button type="button" className="toolbar-button theme-toggle" aria-label="Dark theme" aria-pressed={theme === "dark"}
    title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    onClick={() => {
      const next = theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(themeKey, next); } catch { /* Keep the selected theme in memory. */ }
      window.dispatchEvent(new Event("eventlab:theme"));
    }}>
    {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}<span>{theme === "dark" ? "Light" : "Dark"}</span>
  </button>;
}

// IntersectionObserver only schedules CSS reveals. Content remains visible without JS.
export function ScrollEffects({ route }: { route: string }) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!("IntersectionObserver" in window)) return;
    const selector = "[data-reveal], .mission-heading, .station-content .panel, .outcome, .verify-action, .report-grid > article";
    const tracked = new Set<HTMLElement>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target as HTMLElement;
        element.classList.add("reveal-visible");
        observer.unobserve(element);
      });
    }, { threshold: 0, rootMargin: "0px 0px -24px 0px" });
    const scan = () => {
      document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
        if (tracked.has(element)) return;
        tracked.add(element);
        if (media.matches) return;
        element.classList.add("reveal-ready");
        // Never obscure a panel that already contains keyboard focus.
        if (element.contains(document.activeElement)) element.classList.add("reveal-visible");
        else observer.observe(element);
      });
    };
    const revealFocused = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLElement>(".reveal-ready");
      if (element) {
        element.classList.add("reveal-visible");
        observer.unobserve(element);
      }
    };
    const reduceMotion = () => {
      if (media.matches) {
        tracked.forEach((element) => element.classList.add("reveal-visible"));
        observer.disconnect();
      }
    };
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(document.getElementById("main")!, { childList: true, subtree: true });
    document.addEventListener("focusin", revealFocused);
    media.addEventListener("change", reduceMotion);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      document.removeEventListener("focusin", revealFocused);
      media.removeEventListener("change", reduceMotion);
      tracked.forEach((element) => element.classList.remove("reveal-ready", "reveal-visible"));
    };
  }, [route]);
  return null;
}
