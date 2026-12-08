import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getContactEmail, siteConfig } from "@/lib/site";

export default function Home() {
  const contactEmail = getContactEmail();
  const contactHref = contactEmail
    ? `mailto:${contactEmail}?subject=${encodeURIComponent("Request access to Pigouvian Intelligence")}`
    : undefined;

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="hero" role="banner">
        <SiteHeader variant="hero" current="home" />

        <div className="hero-content">
          <p className="hero-brand">{siteConfig.name}</p>
          <h1 className="hero-title">
            Economic policy for the age of automation.
          </h1>
          <p className="hero-copy">{siteConfig.description}</p>
          <div className="cta-row">
            <Link className="button button-primary" href="/uk-simulator">
              Open UK Simulator
            </Link>
            <a className="button button-secondary" href="#request-access">
              Request access
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        <section
          id="simulator"
          className="section"
          aria-labelledby="simulator-heading"
        >
          <div className="section-inner">
            <p className="section-kicker">In development</p>
            <h2 id="simulator-heading" className="section-title">
              Automation Policy Simulator
            </h2>
            <p className="section-copy">
              The public UK Simulator compares No new levy with With a levy for
              an illustrative sector. Broader research still evaluates trade-offs
              across instruments — including payroll tax reductions and worker
              retraining support — and can support a conclusion that no new
              policy is warranted.
            </p>
            <div className="simulator-panel">
              <ul className="instrument-list">
                <li>No new levy versus with a levy</li>
                <li>Automation levies</li>
                <li>Payroll tax reductions</li>
                <li>Worker retraining support</li>
              </ul>
              <div className="cta-row" style={{ marginTop: "1.75rem" }}>
                <Link className="button button-accent" href="/uk-simulator">
                  View UK Simulator
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          id="founder"
          className="section"
          style={{ background: "var(--panel)" }}
          aria-labelledby="founder-heading"
        >
          <div className="section-inner founder-layout">
            <div>
              <p className="section-kicker">Founder</p>
              <h2 id="founder-heading" className="section-title">
                Michael Testa
              </h2>
            </div>
            <div>
              <div className="founder-rule" aria-hidden="true" />
              <p className="section-copy">
                Michael Testa is an economist with an MSc in Economics from UCL
                and experience in economic policy and carbon markets.
              </p>
            </div>
          </div>
        </section>

        <section
          id="request-access"
          className="section"
          aria-labelledby="request-access-heading"
        >
          <div className="section-inner">
            <p className="section-kicker">Private workspace</p>
            <h2 id="request-access-heading" className="section-title">
              Request access
            </h2>
            <p className="section-copy">
              A private workspace is planned for collaborators who need more
              than the public UK Simulator. It is intended to support
              configurable scenarios, saved comparisons, and AI-assisted
              explanations grounded in model outputs.
            </p>
            <p className="section-copy">
              Authentication, data infrastructure and the assistant layer sit
              outside this landing release. Access requests will open once that
              workspace is ready.
            </p>
            {contactHref ? (
              <div className="cta-row" style={{ marginTop: "1.75rem" }}>
                <a className="button button-accent" href={contactHref}>
                  Request access via {contactEmail}
                </a>
              </div>
            ) : (
              <p className="availability-note" role="note">
                Access requests are not open yet. A contact address has not been
                configured for this preview; the request button will appear once
                an address is supplied.
              </p>
            )}
          </div>
        </section>

        <section
          id="collaborate"
          className="section"
          style={{ background: "var(--panel)" }}
          aria-labelledby="collaborate-heading"
        >
          <div className="section-inner">
            <p className="section-kicker">Research</p>
            <h2 id="collaborate-heading" className="section-title">
              Discuss research collaborations or commissioned modelling
            </h2>
            <p className="section-copy">
              Pigouvian Intelligence works with UK policymakers, economic
              consultancies and research institutions. We welcome conversations
              about research collaborations or commissioned modelling.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
