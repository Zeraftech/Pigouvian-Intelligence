import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <div className="footer-brand">{siteConfig.name}</div>
          <div>{siteConfig.domain}</div>
        </div>
        <p>
          Economic models for policy responses to labour-displacing automation.
        </p>
      </div>
    </footer>
  );
}
