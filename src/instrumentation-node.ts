import { runSetup } from "./lib/setup";

export async function setupNode() {
  await runSetup().catch((e) => console.error("[setup]", e));
}
