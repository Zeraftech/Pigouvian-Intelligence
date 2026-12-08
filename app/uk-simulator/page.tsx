import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { UkSimulatorApp } from "@/components/simulator/uk-simulator-app";
import { getContactEmail, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "UK Automation Policy Simulator",
  description:
    "Public UK Automation Policy Simulator from Pigouvian Intelligence. Compare No new levy with With a levy for an illustrative UK sector using validated static model exports.",
  alternates: {
    canonical: "/uk-simulator",
  },
  openGraph: {
    title: `UK Automation Policy Simulator · ${siteConfig.name}`,
    description:
      "Guided side-by-side comparison of No new levy and With a levy. Results load from a validated static export of the Python engine.",
    url: `${siteConfig.url}/uk-simulator`,
  },
};

export default function UkSimulatorPage() {
  const contactEmail = getContactEmail();
  const contactHref = contactEmail
    ? `mailto:${contactEmail}?subject=${encodeURIComponent("Discuss a UK automation policy pilot")}`
    : undefined;

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="page-top" role="banner">
        <SiteHeader variant="page" current="uk-simulator" />
      </header>

      <main id="main" className="sim-page">
        <div className="section-inner sim-page-inner">
          <UkSimulatorApp
            contactHref={contactHref}
            contactEmail={contactEmail}
          />

          <section
            className="sim-footer-links"
            aria-labelledby="sim-next-heading"
          >
            <h2 id="sim-next-heading" className="sim-panel-title">
              After the public comparison
            </h2>
            <p className="section-copy">
              Configurable scenarios, saved comparisons and AI-assisted
              explanations belong in the planned private workspace. This public
              page stays browser-only and reads static exports only.
            </p>
            <div className="cta-row" style={{ marginTop: "1.25rem" }}>
              <Link className="button button-ghost" href="/#request-access">
                Request access
              </Link>
              <Link className="button button-ghost" href="/">
                Back to home
              </Link>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
