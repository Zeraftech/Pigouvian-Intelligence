import Link from "next/link";
import { getContactEmail, getPilotMailtoHref, siteConfig } from "@/lib/site";

type SiteHeaderProps = {
  variant?: "hero" | "page";
  current?: "home" | "uk-simulator";
};

export function SiteHeader({
  variant = "page",
  current,
}: SiteHeaderProps) {
  const contactEmail = getContactEmail();
  const pilotHref = getPilotMailtoHref();

  const navItems = [
    { href: "/", label: "Home", key: "home" as const, external: false },
    {
      href: "/uk-simulator",
      label: "UK Simulator",
      key: "uk-simulator" as const,
      external: false,
    },
    ...(contactEmail
      ? [
          {
            href: pilotHref,
            label: "Discuss a pilot",
            key: "discuss-pilot" as const,
            external: true,
          },
        ]
      : []),
  ];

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
              {item.external ? (
                <a href={item.href}>{item.label}</a>
              ) : (
                <Link
                  href={item.href}
                  aria-current={current === item.key ? "page" : undefined}
                >
                  {item.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
