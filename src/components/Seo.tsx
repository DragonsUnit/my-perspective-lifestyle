import { Helmet } from "react-helmet-async";

const SITE_URL = "https://perspective-scribe-303.lovable.app";
const SITE_NAME = "Aero";

interface SeoProps {
  title: string;
  description: string;
  /** Path beginning with "/" — used for canonical and og:url */
  path?: string;
  /** Absolute https URL only */
  image?: string;
  /** Private/authenticated pages should not be indexed */
  noindex?: boolean;
  type?: "website" | "article";
  jsonLd?: Record<string, unknown>;
}

export function Seo({
  title,
  description,
  path,
  image,
  noindex = false,
  type = "website",
  jsonLd,
}: SeoProps) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const url = path ? `${SITE_URL}${path}` : undefined;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {url && <link rel="canonical" href={url} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      {url && <meta property="og:url" content={url} />}
      {image && <meta property="og:image" content={image} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {image && <meta name="twitter:image" content={image} />}

      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
}

export default Seo;
