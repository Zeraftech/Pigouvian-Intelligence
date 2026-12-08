export const siteConfig = {
  name: "Pigouvian Intelligence",
  domain: "pigouvianintelligence.com",
  url: "https://pigouvianintelligence.com",
  description:
    "Pigouvian Intelligence develops economic models to help institutions compare policy responses to labour-displacing automation and understand their effects on employment, productivity and public finances.",
  audience:
    "UK policymakers, economic consultancies, and research institutions",
} as const;

/** Configurable contact address. Leave unset to hide the contact CTA. */
export function getContactEmail(): string | undefined {
  const value = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return value ? value : undefined;
}
