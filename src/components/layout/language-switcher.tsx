import { ChevronDown, Languages } from "lucide-react";
import { useEffect, useState } from "react";
import {
  TRANSLATOR_LANGUAGES,
  translatorChangeLanguage,
  translatorCurrentLanguage,
} from "@/components/common/site-translator";
import DropdownMenu from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

const OPTIONS = TRANSLATOR_LANGUAGES.map((language) => ({
  value: language.id,
  label: language.name,
}));

/**
 * The site's language menu, driven by translate.js (see site-translator.tsx)
 * instead of the built-in locale switcher: picking a language translates the
 * rendered page rather than reloading the interface strings.
 */
export function TranslateLanguageMenu({
  className,
  icon = false,
}: {
  className?: string;
  /** Show only the languages icon, as the slim toolbars do. */
  icon?: boolean;
}) {
  const [value, setValue] = useState(OPTIONS[0].value);

  // The translator initialises shortly after hydration; follow its language
  // once it is up (a chosen language also survives a page reload).
  useEffect(() => {
    let tries = 0;
    const timer = window.setInterval(() => {
      const current = translatorCurrentLanguage();
      if (current) {
        setValue(current);
        window.clearInterval(timer);
      } else if (++tries >= 40) {
        window.clearInterval(timer);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <DropdownMenu
      value={value}
      options={OPTIONS}
      onChange={(id) => {
        setValue(id);
        translatorChangeLanguage(id);
      }}
      ariaLabel={m.common_switch_language()}
      triggerClassName={cn(
        icon
          ? "group"
          : "group fuwari-input inline-flex w-auto items-center gap-2 text-left",
        className,
      )}
      trigger={
        icon ? (
          <>
            <Languages
              size={18}
              strokeWidth={1.5}
              className="transition-transform group-hover:scale-110"
            />
            <ChevronDown
              size={12}
              className="ml-1 opacity-70 transition-transform duration-200 group-aria-expanded:rotate-180"
            />
          </>
        ) : undefined
      }
    />
  );
}

/** The slim languages tool of the theme shells' bars and rails. */
export function LanguageSwitcher({ className }: { className: string }) {
  return <TranslateLanguageMenu className={className} icon />;
}
