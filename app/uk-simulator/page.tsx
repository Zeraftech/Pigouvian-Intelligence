import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "UK Simulator",
  description:
    "UK Automation Policy Simulator from Pigouvian Intelligence. The first release will compare a no-new-policy baseline with an illustrative automation levy. Live results will appear only from a validated static export of the Python engine.",
  alternates: {
    canonical: "/uk-simulator",
  },
  openGraph: {
    title: `UK Simulator · ${siteConfig.name}`,
    description:
      "Compare fixed UK automation policy scenarios. In development — results reserved until a validated model export is available.",
    url: `${siteConfig.url}/uk-simulator`,
  },
};

const scenarios = [
  {
    id: "no-new-policy",
    name: "No new policy",
    summary:
      "Baseline path with existing policy settings and no additional automation instrument.",
  },
  {
    id: "illustrative-automation-levy",
    name: "Illustrative automation levy",
    summary:
      "Fixed illustrative levy scenario for comparison against the baseline in the first public release.",
  },
] as const;

export default function UkSimulatorPage() {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="page-top" role="banner">
        <SiteHeader variant="page" current="uk-simulator" />
      </header>

      <main id="main">
        <section className="section page-intro" aria-labelledby="simulator-heading">
          <div className="section-inner">
            <p className="section-kicker">In development</p>
            <h1 id="simulator-heading" className="section-title">
              UK Simulator
            </h1>
            <p className="section-copy">
              The first public release will let visitors compare two fixed
              scenarios: <strong>No new policy</strong> and{" "}
              <strong>Illustrative automation levy</strong>. Live result values
              will be shown only once they are available as a validated static
              export from the Python engine. This page does not invent numbers
              or run a separate frontend simulation.
            </p>
            <p className="section-copy">
              Wider instrument comparisons, configurable scenarios and private
              workspace features remain separate work.
            </p>
          </div>
        </section>

        <section
          className="section"
          style={{ background: "var(--panel)" }}
          aria-labelledby="scenarios-heading"
        >
          <div className="section-inner">
            <div className="shell-heading-row">
              <div>
                <p className="section-kicker">Fixed scenarios</p>
                <h2 id="scenarios-heading" className="section-title section-title-wide">
                  First-release comparison
                </h2>
              </div>
            </div>
            <div className="scenario-grid" role="list">
              {scenarios.map((scenario) => (
                <article
                  key={scenario.id}
                  className="scenario-card"
                  role="listitem"
                >
                  <p className="scenario-label">Scenario</p>
                  <h3 className="scenario-name">{scenario.name}</h3>
                  <p className="scenario-summary">{scenario.summary}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="results-heading">
          <div className="section-inner simulator-shell">
            <div className="results-panel" aria-labelledby="results-heading">
              <div className="panel-header">
                <p className="section-kicker">Results</p>
                <h2 id="results-heading" className="panel-title">
                  Comparison output
                </h2>
              </div>
              <div className="results-placeholder" aria-live="polite">
                <p className="placeholder-title">Awaiting validated model export</p>
                <p className="placeholder-copy">
                  Employment, productivity and public-finance indicators will
                  appear here when a reviewed static export from the Python
                  engine is wired into this page. No provisional figures are
                  shown in this shell.
                </p>
              </div>
            </div>

            <aside
              className="assumptions-panel"
              aria-labelledby="assumptions-heading"
            >
              <div className="panel-header">
                <p className="section-kicker">Assumptions</p>
                <h2 id="assumptions-heading" className="panel-title">
                  Model assumptions
                </h2>
              </div>
              <ul className="assumptions-list">
                <li>
                  Scenario definitions for the first release stay fixed: No new
                  policy versus Illustrative automation levy.
                </li>
                <li>
                  Parameter values and calibrated baselines will be listed here
                  from the validated export, not authored in the frontend.
                </li>
                <li>
                  Until that export is attached, this panel remains a reserved
                  place for transparent model documentation.
                </li>
              </ul>
            </aside>
          </div>
        </section>

        <section className="section" style={{ background: "var(--panel)" }}>
          <div className="section-inner">
            <p className="section-kicker">Next</p>
            <h2 className="section-title section-title-wide">
              Need configurable scenarios later?
            </h2>
            <p className="section-copy">
              Request access points to a planned private workspace for
              configurable scenarios, saved comparisons and AI-assisted
              explanations grounded in model outputs.
            </p>
            <div className="cta-row" style={{ marginTop: "1.75rem" }}>
              <Link className="button button-accent" href="/#request-access">
                Request access
              </Link>
              <Link className="button button-ghost" href="/">
                Back to home
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
