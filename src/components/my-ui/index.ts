/*
  my-ui — tous les composants du kit.
  import { Button, Select, DataTable, useToast } from "@/components/my-ui";

  À poser une fois dans app/layout.tsx :
    <ThemeProvider> <TooltipProvider> <ToastProvider> … </ToastProvider> </TooltipProvider> </ThemeProvider>
  et dans app/globals.css :
    @import "tailwindcss";
    @import "../components/my-ui/styles.css";
*/

// Base
export * from "./lib/utils";
export * from "./lib/hooks";
export * from "./icon";
export * from "./theme";
export * from "./theme-script";
export * from "./tooltip";

// Actions et champs
export * from "./button";
export * from "./field";
export * from "./choice";
export * from "./select";
export * from "./autocomplete";
export * from "./tag-input";
export * from "./date-picker";
export * from "./inputs";
export * from "./file-list";

// Affichage
export * from "./avatar";
export * from "./badge";
export * from "./card";
export * from "./kpi";
export * from "./sparkline";
export * from "./charts";
export * from "./chart-data";
export * from "./data-charts";
export * from "./chart-figures";
export * from "./nav";
export * from "./data-table";
export * from "./accordion";

// Retours et superpositions
export * from "./feedback";
export * from "./skeletons";
export * from "./toast";
export * from "./dialog";
export * from "./popover";
export * from "./command";
export * from "./side-panel";

// Bases complémentaires
export * from "./combobox";
export * from "./date-range-picker";
export * from "./time-picker";
export * from "./dual-range-slider";
export * from "./choice-cards";
export * from "./context-menu";
export * from "./hover-card";
export * from "./scroll-area";
export * from "./resizable";
export * from "./rich-text-editor";
export * from "./avatar-upload";
export * from "./qr-code";
export * from "./signature-pad";
export * from "./lib/popup";

// Écrans et pages
export * from "./status-pages";
export * from "./auth";
export * from "./settings";
export * from "./wizard";
export * from "./onboarding";
export * from "./permissions";
export * from "./messages";
export * from "./print";
export * from "./lib/drag";

// Migration des pages (sonner, window.confirm, photos, chargement…)
export * from "./migration";

// École
export * from "./school";
