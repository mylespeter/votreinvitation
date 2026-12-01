import { SkeletonPage } from "@/components/my-ui";

/** Affiché pendant le chargement d'une page de l'espace de gestion. */
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl p-4 sm:p-6">
      <SkeletonPage filters={2} rows={6} />
    </div>
  );
}
