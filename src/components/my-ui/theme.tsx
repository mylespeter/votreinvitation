"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Icon } from "./icon";
import { cn } from "./lib/utils";
import { ACCENT_KEY, THEME_KEY } from "./theme-script";

export type ThemeMode = "light" | "dark" | "system";

/** Couleurs proposées aux écoles. */
export const ACCENTS = [
  { name: "Bleu", value: "#2563eb" },
  { name: "Sarcelle", value: "#0f766e" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Framboise", value: "#be123c" },
  { name: "Orange brûlé", value: "#c2410c" },
] as const;

interface ThemeCtx {
  theme: ThemeMode;
  resolved: "light" | "dark";
  setTheme: (t: ThemeMode) => void;
  toggle: () => void;
  accent: string;
  setAccent: (c: string) => void;
}

const Ctx = createContext<ThemeCtx | null>(null);

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* navigation privée : on garde la valeur pour la session */
  }
}
function systemDark() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Évite que toutes les transitions jouent au changement de thème. */
function withoutTransitions(fn: () => void) {
  const s = document.createElement("style");
  s.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(s);
  fn();
  void document.body.offsetHeight;
  requestAnimationFrame(() => s.remove());
}

export function ThemeProvider({
  children,
  defaultTheme = "system",
  defaultAccent = ACCENTS[0].value,
}: {
  children: React.ReactNode;
  defaultTheme?: ThemeMode;
  defaultAccent?: string;
}) {
  const [theme, setThemeState] = useState<ThemeMode>(defaultTheme);
  const [sysDark, setSysDark] = useState(false);
  const [accent, setAccentState] = useState(defaultAccent);
  const [ready, setReady] = useState(false);

  // Lecture des préférences enregistrées (après le premier rendu, pour l'hydratation)
  useEffect(() => {
    setReady(true);
    const t = read(THEME_KEY) as ThemeMode | null;
    if (t === "light" || t === "dark" || t === "system") setThemeState(t);
    const a = read(ACCENT_KEY);
    if (a) setAccentState(a);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSysDark(mq.matches);
    const on = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const resolved: "light" | "dark" = theme === "system" ? (sysDark ? "dark" : "light") : theme;

  // Le script du <head> a déjà posé le bon thème : on n'y touche qu'une fois les préférences lues
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    if (root.classList.contains("dark") === (resolved === "dark")) return;
    withoutTransitions(() => root.classList.toggle("dark", resolved === "dark"));
  }, [resolved, ready]);

  useEffect(() => {
    if (ready) document.documentElement.style.setProperty("--accent", accent);
  }, [accent, ready]);

  const setTheme = useCallback((t: ThemeMode) => {
    setThemeState(t);
    write(THEME_KEY, t);
  }, []);

  const toggle = useCallback(() => {
    const isDark = document.documentElement.classList.contains("dark");
    const next = isDark ? "light" : "dark";
    // Si le choix rejoint celui du système, on repasse en « système »
    setTheme(next === (systemDark() ? "dark" : "light") ? "system" : next);
  }, [setTheme]);

  const setAccent = useCallback((c: string) => {
    setAccentState(c);
    write(ACCENT_KEY, c);
  }, []);

  const value = useMemo(
    () => ({ theme, resolved, setTheme, toggle, accent, setAccent }),
    [theme, resolved, setTheme, toggle, accent, setAccent],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTheme doit être utilisé dans <ThemeProvider>.");
  return c;
}

/**
 * Bouton lune / soleil. Les deux icônes sont dans le HTML et c'est la classe
 * .dark qui choisit : aucun décalage à l'hydratation.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { toggle, resolved } = useTheme();
  const label = resolved === "dark" ? "Passer en mode clair" : "Passer en mode sombre";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      data-tip={label}
      data-tip-pos="bottom"
      className={cn(
        "inline-flex size-9 flex-none items-center justify-center rounded-full border border-line bg-card text-ink-2",
        "transition-colors hover:bg-soft hover:text-ink",
        className,
      )}
    >
      <Icon name="moon" size={17} className="dark:hidden" />
      <Icon name="sun" size={17} className="hidden dark:block" />
    </button>
  );
}

/** Choix Clair / Sombre / Système, pour une page de réglages. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const opts: Array<{ v: ThemeMode; label: string; icon: "sun" | "moon" | "monitor" }> = [
    { v: "light", label: "Clair", icon: "sun" },
    { v: "dark", label: "Sombre", icon: "moon" },
    { v: "system", label: "Système", icon: "monitor" },
  ];
  return (
    <div role="radiogroup" aria-label="Apparence" className={cn("inline-flex gap-0.5 rounded-full border border-line bg-head p-1", className)}>
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={theme === o.v}
          onClick={() => setTheme(o.v)}
          className={cn(
            "inline-flex h-[30px] items-center gap-1.5 rounded-full border border-transparent px-3 text-[13px] font-medium text-ink-2",
            "aria-checked:border-line aria-checked:bg-card aria-checked:text-ink",
          )}
        >
          <Icon name={o.icon} size={14} />
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Pastilles de couleur de l'école. */
export function AccentPicker({ className, colors = ACCENTS }: { className?: string; colors?: ReadonlyArray<{ name: string; value: string }> }) {
  const { accent, setAccent } = useTheme();
  return (
    <div role="radiogroup" aria-label="Couleur de l'école" className={cn("flex items-center gap-1.5", className)}>
      {colors.map((c) => (
        <button
          key={c.value}
          type="button"
          role="radio"
          aria-checked={accent.toLowerCase() === c.value.toLowerCase()}
          aria-label={c.name}
          data-tip={`Couleur : ${c.name}`}
          data-tip-pos="bottom"
          onClick={() => setAccent(c.value)}
          style={{ background: c.value }}
          className="size-[22px] cursor-pointer rounded-full p-0 aria-checked:shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--accent)] max-sm:size-5"
        />
      ))}
    </div>
  );
}
