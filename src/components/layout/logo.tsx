import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * The Corpus365 logo. `dark` tone is for light backgrounds (red "Corpus");
 * `light` tone is for navy backgrounds (white "Corpus"). "365" stays amber.
 */
export function Logo({ tone = "dark", className, href = "/" }: { tone?: "dark" | "light"; className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center", className)} aria-label="Corpus365 home">
      <Image
        src={tone === "dark" ? "/brand/corpus365-logo.webp" : "/brand/corpus365-logo-light.webp"}
        alt="Corpus365"
        width={399}
        height={128}
        priority
        className="h-9 w-auto sm:h-10"
      />
    </Link>
  );
}

/** Just the "C" mark, for tight spaces such as the signed-in header. */
export function LogoMark({ className }: { className?: string }) {
  return <Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className={cn("h-9 w-auto", className)} />;
}
