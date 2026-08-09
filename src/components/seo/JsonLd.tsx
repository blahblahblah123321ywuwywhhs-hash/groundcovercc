import { getOrganizationJsonLd } from "@/lib/seo/site";

export function JsonLd() {
  const data = getOrganizationJsonLd();

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
