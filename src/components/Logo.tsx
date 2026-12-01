import { cn } from "@/components/my-ui/lib/utils";

/** Logo « Votre Invitation » : version claire ou sombre selon le thème de l'application. */
export function Logo({ className = "h-8", vertical }: { className?: string; vertical?: boolean }) {
  const base = vertical ? "logo-vertical" : "logo-horizontal";
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/${base}-light.svg`} alt="Votre Invitation" className={cn("w-auto max-w-full dark:hidden", className)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/${base}-dark.svg`} alt="" aria-hidden className={cn("hidden w-auto max-w-full dark:block", className)} />
    </>
  );
}
