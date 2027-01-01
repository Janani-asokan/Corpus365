import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { getCurrentUser, HOME_FOR_ROLE } from "@/server/auth/guards";
import { readCartLines } from "@/server/cart";
import { logoutAction } from "@/server/actions/auth.actions";
import { LinkButton, buttonStyles } from "@/components/ui/button";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";

export const MAIN_NAV = [
  { href: "/marketplace", label: "Explore Applications" },
  { href: "/categories", label: "Categories" },
  { href: "/solutions", label: "Solutions" },
  { href: "/developers", label: "For Technologists" },
  { href: "/partners", label: "For Partners" },
  { href: "/about", label: "About Us" },
];

const DASHBOARD_LABEL = { client: "My account", partner: "Partner portal", developer: "Technologist console", admin: "Admin" } as const;

export async function SiteHeader() {
  const [user, cartLines] = await Promise.all([getCurrentUser(), readCartLines()]);
  const cartCount = cartLines.reduce((n, l) => n + l.quantity, 0);

  const mobileLinks = [
    ...MAIN_NAV,
    { href: "/hardware", label: "Hardware" },
    ...(user
      ? [{ href: HOME_FOR_ROLE[user.role], label: DASHBOARD_LABEL[user.role] }]
      : [{ href: "/login", label: "Sign in" }, { href: "/solutions", label: "Start a project" }]),
  ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line/70 bg-white/80 shadow-[0_1px_3px_rgb(20_45_78/0.06)] backdrop-blur-xl backdrop-saturate-150">
      <div className="container-page relative flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-0.5">
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-paper hover:text-ink">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/cart" className="relative grid size-10 place-items-center rounded-lg text-ink hover:bg-paper" aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}>
            <ShoppingCart className="size-5" aria-hidden />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{cartCount}</span>
            )}
          </Link>
          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <LinkButton href={HOME_FOR_ROLE[user.role]} variant="secondary" size="sm">{DASHBOARD_LABEL[user.role]}</LinkButton>
                <form action={logoutAction}>
                  <button type="submit" className={buttonStyles({ variant: "ghost", size: "sm" })}>Sign out</button>
                </form>
              </>
            ) : (
              <>
                <LinkButton href="/login" variant="ghost" size="sm">Sign In</LinkButton>
                <LinkButton href="/solutions" size="sm">Start a Project</LinkButton>
              </>
            )}
          </div>
          <MobileMenu links={mobileLinks} />
        </div>
      </div>
    </header>
  );
}
