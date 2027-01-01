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
  selectLanguageTag: {
    show: boolean;
    alreadyRender: boolean;
    render: () => void;
    refreshRender: () => void;
  };
  request: {
    api: {
      language: Array<{ id: string; name: string }> | string;
    };
  };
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
const STYLE_ID = "site-translator-style";
const SCRIPT_SRC = "/translate.js";
const LOCAL_LANGUAGE = "chinese_simplified";

const LANGUAGES = [
  { id: "chinese_simplified", name: "简体中文" },
  { id: "english", name: "English" },
  { id: "japanese", name: "日本語" },
  { id: "korean", name: "한국어" },
  { id: "french", name: "Français" },
  { id: "german", name: "Deutsch" },
  { id: "spanish", name: "Español" },
  { id: "russian", name: "Русский" },
];

const STYLE = `
#translate {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 9999;
}
#translateSelectLanguage {
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid var(--fuwari-border, rgba(128, 128, 128, 0.3));
  background: var(--fuwari-card-bg, #ffffff);
  color: var(--fuwari-fore, #333333);
  font-size: 13px;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}
body[data-translator-off="true"] #translate {
  display: none !important;
}
`;

function initTranslator() {
  const t = window.translate;
  if (!t) return false;
  t.language.setLocal(LOCAL_LANGUAGE);
  t.request.api.language = LANGUAGES;
  t.selectLanguageTag.show = true;
  for (const tag of ["code", "pre", "textarea"]) {
    if (!t.ignore.tag.includes(tag)) t.ignore.tag.push(tag);
  }
  t.listener.start();
  t.execute();
  if (!document.getElementById("translateSelectLanguage")) {
    t.selectLanguageTag.alreadyRender = false;
    t.selectLanguageTag.refreshRender();
  }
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

  // Style stays mounted so the switcher can be hidden on Admin without a flash.
  useEffect(() => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = STYLE;
    document.head.appendChild(style);
  }, []);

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
