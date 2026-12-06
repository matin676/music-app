import { Helmet } from "@dr.pogodin/react-helmet";

const SITE_NAME = "Apna Player";
const DEFAULT_DESCRIPTION =
  "Stream curated tracks, explore multi-artist collaborations, build custom playlists, and listen uninterrupted on Apna Player.";
const DEFAULT_IMAGE = "/logo512.png";

const toAbsoluteUrl = (maybeRelative, origin) => {
  if (!maybeRelative) return undefined;
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;
  if (!origin) return maybeRelative;
  return `${origin}${maybeRelative.startsWith("/") ? "" : "/"}${maybeRelative}`;
};

const SEO = ({ title, description, keywords, image, canonicalPath }) => {
  const fullTitle = title
    ? `${title} | ${SITE_NAME}`
    : `${SITE_NAME} — Studio-Grade Music Streaming`;
  const siteDescription = description || DEFAULT_DESCRIPTION;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const ogImage = toAbsoluteUrl(image || DEFAULT_IMAGE, origin);
  const canonicalUrl =
    canonicalPath && origin
      ? `${origin}${canonicalPath}`
      : typeof window !== "undefined"
        ? `${origin}${window.location.pathname}`
        : undefined;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={siteDescription} />
      {keywords && <meta name="keywords" content={keywords} />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={siteDescription} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {ogImage && <meta property="og:image" content={ogImage} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={siteDescription} />
      {ogImage && <meta name="twitter:image" content={ogImage} />}
    </Helmet>
  );
};

export default SEO;
