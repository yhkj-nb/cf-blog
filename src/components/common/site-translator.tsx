import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

/**
 * translate.js (https://github.com/xnx3/translate) integration.
 *
 * Loaded only on public pages: the Admin editor must never have its DOM text
 * rewritten by the translator, or a translated draft could be saved as content.
 * The language list is bundled locally so the switcher renders even when the
 * upstream translation API is unreachable.
 */
interface TranslatorApi {
  language: {
    setLocal: (language: string) => void;
    getCurrent: () => string | null;
  };
  changeLanguage: (languageName: string) => void;
  selectLanguageTag: {
    show: boolean;
    alreadyRender: boolean;
    render: () => void;
    refreshRender: () => void;
  };
  request: {
    api: {
      host: string[];
      language: Array<{ id: string; name: string }> | string;
    };
  };
  storage: { set: (key: string, value: unknown) => void };
  listener: { start: () => void; reset: () => void };
  ignore: { tag: string[] };
  execute: () => void;
}

declare global {
  interface Window {
    translate?: TranslatorApi;
  }
}

const SCRIPT_ID = "site-translator-script";
const SCRIPT_SRC = "/translate.js";
const LOCAL_LANGUAGE = "chinese_simplified";

/** Languages offered by the site's translation switchers (menu and navbar). */
export const TRANSLATOR_LANGUAGES = [
  { id: "chinese_simplified", name: "简体中文" },
  { id: "english", name: "English" },
  { id: "japanese", name: "日本語" },
  { id: "korean", name: "한국어" },
  { id: "french", name: "Français" },
  { id: "german", name: "Deutsch" },
  { id: "spanish", name: "Español" },
  { id: "russian", name: "Русский" },
] as const;

/** The language translate.js is currently showing, if it is one of ours. */
export function translatorCurrentLanguage(): string | null {
  const id = window.translate?.language.getCurrent();
  if (!id) return null;
  return TRANSLATOR_LANGUAGES.some((language) => language.id === id)
    ? id
    : null;
}

/** Switch the whole site to a language of {@link TRANSLATOR_LANGUAGES}. */
export function translatorChangeLanguage(id: string): void {
  window.translate?.changeLanguage(id);
}

function initTranslator() {
  const t = window.translate;
  if (!t) return false;
  t.language.setLocal(LOCAL_LANGUAGE);
  t.request.api.language = [...TRANSLATOR_LANGUAGES];
  // The upstream's HTTPS API fails TLS handshakes in modern browsers, so
  // translate.js talks to our same-origin Worker proxy instead (which uses
  // plain HTTP upstream). Drop any cached host measurements from the old API.
  const proxyHost = `${window.location.origin}/api/translate/`;
  t.request.api.host = [proxyHost];
  t.storage.set("speedDetectionControl_hostQueue", "");
  t.storage.set("speedDetectionControl_lasttime", "0");
  t.storage.set("speedDetectionControl_hostQueueIndex", "0");
  // The switcher lives in the menu and the navbar (see language-switcher.tsx);
  // translate.js's own floating select stays off.
  t.selectLanguageTag.show = false;
  for (const tag of ["code", "pre", "textarea"]) {
    if (!t.ignore.tag.includes(tag)) t.ignore.tag.push(tag);
  }
  t.listener.start();
  t.execute();
  return true;
}

function loadTranslator(onReady: () => void) {
  if (window.translate) {
    onReady();
    return;
  }
  if (document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.type = "module";
  script.src = SCRIPT_SRC;
  script.async = true;
  script.addEventListener("load", onReady, { once: true });
  document.head.appendChild(script);
}

export function SiteTranslator({ enabled }: { enabled: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    document.body.dataset.translatorOff = enabled ? "false" : "true";
    if (!enabled) {
      window.translate?.listener.reset();
      return;
    }
    // Wait for React's streaming hydration to finish before translate.js
    // rewrites any text nodes; touching them mid-hydration triggers #418.
    const loadTimer = window.setTimeout(() => {
      loadTranslator(() => {
        if (initTranslator()) return;
        // The module may expose window.translate slightly after the load event.
        let tries = 0;
        const poll = window.setInterval(() => {
          if (initTranslator() || ++tries >= 20) window.clearInterval(poll);
        }, 50);
      });
    }, 1200);
    return () => window.clearTimeout(loadTimer);
  }, [enabled]);

  // Client-side route changes swap the page body; translate the new content.
  useEffect(() => {
    if (!enabled || !window.translate) return;
    const timer = window.setTimeout(() => window.translate?.execute(), 350);
    return () => window.clearTimeout(timer);
  }, [enabled, pathname]);

  return null;
}
