import Link from "next/link";
import { siteConfig } from "@/lib/site";

type SiteHeaderProps = {
  variant?: "hero" | "page";
  current?: "home" | "uk-simulator" | "request-access";
};

const navItems = [
  { href: "/", label: "Home", key: "home" as const },
  { href: "/uk-simulator", label: "UK Simulator", key: "uk-simulator" as const },
  {
    href: "/#request-access",
    label: "Request access",
    key: "request-access" as const,
  },
];

export function SiteHeader({
  variant = "page",
  current,
}: SiteHeaderProps) {
  return (
    <div
      className={
        variant === "hero" ? "site-header" : "site-header site-header-page"
      }
    >
      <Link className="brand-mark" href="/">
        {siteConfig.name}
      </Link>
      <nav aria-label="Primary">
        <ul className="nav-links">
          {navItems.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current === item.key ? "page" : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
