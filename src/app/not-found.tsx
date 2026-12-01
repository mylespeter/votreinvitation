export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-page px-6 text-center">
      <p className="font-script text-6xl text-accent">Oups…</p>
      <p className="mt-4 text-lg font-semibold text-ink">Cette page est introuvable.</p>
      <p className="mt-1 max-w-sm text-sm text-muted">Vérifiez le lien reçu ou contactez les mariés.</p>
    </main>
  );
}
