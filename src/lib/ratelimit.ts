// Limiteur d'essais de connexion (en mémoire du serveur) : 6 essais / 10 minutes par e-mail+IP.
const hits = new Map<string, { n: number; first: number }>();
const WINDOW = 10 * 60_000;
const MAX = 6;

export function tooMany(key: string) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.first > WINDOW) return false;
  return h.n >= MAX;
}
export function fail(key: string) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.first > WINDOW) hits.set(key, { n: 1, first: now });
  else h.n++;
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.first > WINDOW) hits.delete(k);
}
export function reset(key: string) {
  hits.delete(key);
}
