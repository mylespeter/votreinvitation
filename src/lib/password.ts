import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Hachage de mot de passe : scrypt (intégré à Node, aucune dépendance).
// Format stocké : scrypt$<sel hex>$<hash hex>

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  // Même durée de calcul que le compte existe ou non (évite de révéler quels e-mails existent)
  const [scheme, saltHex, hashHex] = (stored ?? "scrypt$00000000000000000000000000000000$00").split("$");
  const key = await derive(password, Buffer.from(saltHex, "hex"));
  if (!stored || scheme !== "scrypt") return false;
  const expected = Buffer.from(hashHex, "hex");
  return expected.length === key.length && timingSafeEqual(expected, key);
}
