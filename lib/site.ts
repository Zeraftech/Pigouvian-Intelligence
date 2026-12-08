export const siteConfig = {
  name: "Pigouvian Intelligence",
  domain: "pigouvianintelligence.com",
  url: "https://pigouvianintelligence.com",
  description:
    "Pigouvian Intelligence develops economic models to help institutions compare policy responses to labour-displacing automation and understand their effects on employment, productivity and public finances.",
  audience:
    "UK policymakers, economic consultancies, and research institutions",
} as const;

/** Public contact used when NEXT_PUBLIC_CONTACT_EMAIL is not set. */
export const DEFAULT_CONTACT_EMAIL = "michael.testa@zeraftech.com";

export const PILOT_ENQUIRY_SUBJECT = "Pigouvian Intelligence pilot enquiry";

/**
 * Public contact address. `NEXT_PUBLIC_CONTACT_EMAIL` overrides the default
 * when provided as a non-empty value.
 */
export function getContactEmail(): string {
  const override = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return override || DEFAULT_CONTACT_EMAIL;
}

/** Mailto for Discuss a pilot CTAs. */
export function getPilotMailtoHref(): string {
  return `mailto:${getContactEmail()}?subject=${encodeURIComponent(PILOT_ENQUIRY_SUBJECT)}`;
}
