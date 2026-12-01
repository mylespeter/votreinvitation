export async function register() {
  // Ce bloc n'est compilé que pour le runtime Node.js (jamais pour Edge / middleware)
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { setupNode } = await import("./instrumentation-node");
    await setupNode();
  }
}
