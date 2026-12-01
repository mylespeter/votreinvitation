import { supabaseAdmin } from "./supabase/admin";
import { mergeSettings } from "./defaults";
import type { Settings } from "./types";

/** Lecture des paramètres côté serveur (page publique). */
export async function getSettingsServer(): Promise<Settings> {
  const { data } = await supabaseAdmin().from("settings").select("data").eq("id", 1).maybeSingle();
  return mergeSettings(data?.data);
}
