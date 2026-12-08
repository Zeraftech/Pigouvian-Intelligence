import type { Metadata } from "next";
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
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
