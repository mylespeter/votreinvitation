import postgres from "postgres";
import { supabaseAdmin } from "./supabase/admin";
import { hashPassword } from "./password";
import { SCHEMA_SQL } from "./schema";

/**
 * Installation automatique au démarrage du serveur :
 *  1. crée / met à jour le schéma (tables, fonctions, sécurité, bucket de stockage)
 *  2. crée le compte administrateur défini dans .env
 * Aucune requête SQL à exécuter à la main.
 */
export async function runSetup() {
  const dbUrl = process.env.SUPABASE_DB_URL;
  if (dbUrl && !dbUrl.includes("[YOUR-PASSWORD]")) {
    const local = /localhost|127\.0\.0\.1/.test(dbUrl);
    const sql = postgres(dbUrl, {
      ssl: local ? false : "require",
      prepare: false,
      max: 1,
      connect_timeout: 15,
      onnotice: () => {},
    });
    try {
      await sql.unsafe(SCHEMA_SQL).simple();
      console.log("✓ [setup] Schéma Supabase prêt");
    } catch (e) {
      console.error("✗ [setup] Erreur schéma :", (e as Error).message);
    } finally {
      await sql.end({ timeout: 5 });
    }
  } else {
    console.warn("⚠ [setup] SUPABASE_DB_URL absent : schéma non installé automatiquement.");
  }

  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) console.warn("⚠ [setup] ADMIN_EMAIL / ADMIN_PASSWORD absents de .env : aucun compte admin créé.");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (url && key && email && password) {
    const db = supabaseAdmin();
    const { data: existing, error: e0 } = await db.from("profiles").select("id,password_hash").eq("email", email).maybeSingle();
    if (e0) return console.error("✗ [setup] Compte admin :", e0.message);
    if (!existing) {
      const { error } = await db
        .from("profiles")
        .insert({ email, full_name: "Administrateur", role: "admin", active: true, password_hash: await hashPassword(password) });
      if (error) console.error("✗ [setup] Compte admin :", error.message);
      else console.log(`✓ [setup] Compte admin créé : ${email} (mot de passe = ADMIN_PASSWORD)`);
    } else {
      // Le compte de .env est toujours admin et actif. Son mot de passe n'est (ré)écrit que s'il
      // n'en a pas encore, ou si ADMIN_RESET_PASSWORD=true (pour récupérer l'accès).
      const patch: Record<string, unknown> = { role: "admin", active: true };
      if (!existing.password_hash || process.env.ADMIN_RESET_PASSWORD === "true") {
        patch.password_hash = await hashPassword(password);
        patch.token_version = 1 + Math.floor(Date.now() / 1000);
      }
      const { error } = await db.from("profiles").update(patch).eq("id", existing.id);
      if (error) console.error("✗ [setup] Compte admin :", error.message);
      else
        console.log(
          patch.password_hash
            ? `✓ [setup] Admin ${email} : mot de passe défini depuis ADMIN_PASSWORD`
            : `✓ [setup] Admin ${email} : mot de passe inchangé (il a déjà été défini ; ADMIN_RESET_PASSWORD=true pour le réinitialiser)`,
        );
    }
  }
}
