/* Fichier sans "use client" : utilisable dans le layout (composant serveur). */

export const THEME_KEY = "ui-theme";
export const ACCENT_KEY = "ui-accent";

export type DefaultTheme = "light" | "dark" | "system";

/**
 * Applique le thème et la couleur de l'école AVANT l'affichage,
 * pour éviter le flash blanc en mode sombre.
 * `defaultTheme` : thème tant que l'utilisateur n'a rien choisi.
 */
export function getThemeScript(defaultTheme: DefaultTheme = "system") {
  return `(function(){try{var d=document.documentElement,t=localStorage.getItem("${THEME_KEY}")||"${defaultTheme}",a=localStorage.getItem("${ACCENT_KEY}");var dark=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);d.classList.toggle("dark",dark);if(a)d.style.setProperty("--accent",a);}catch(e){}})();`;
}
export const themeScript = getThemeScript();

/**
 * À placer dans <head> du layout.
 * Mettez le même `defaultTheme` que sur <ThemeProvider>.
 */
export function ThemeScript({ defaultTheme = "system" }: { defaultTheme?: DefaultTheme }) {
  return <script dangerouslySetInnerHTML={{ __html: getThemeScript(defaultTheme) }} />;
}
