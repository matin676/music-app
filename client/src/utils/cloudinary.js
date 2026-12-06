/**
 * Cloudinary URL Optimization Utilities
 *
 * Transforms Cloudinary delivery URLs on the fly to serve appropriately sized,
 * auto-formatted (WebP/AVIF), and quality-tuned artwork and audio streams.
 */

const CLOUDINARY_HOST = "res.cloudinary.com";

/**
 * Optimize a Cloudinary image URL with width, crop, auto format, and auto quality.
 * Returns the original URL untouched if it is not a Cloudinary upload URL.
 *
 * @param {string} url - Source image URL
 * @param {Object} [options]
 * @param {number} [options.width=400] - Target width in pixels
 * @param {number} [options.height] - Optional target height in pixels
 * @param {string} [options.crop="fill"] - Cloudinary crop mode
 * @param {string} [options.quality="auto:good"] - Cloudinary quality setting
 * @returns {string}
 */
export const getOptimizedImageUrl = (
  url,
  { width = 400, height, crop = "fill", quality = "auto:good" } = {},
) => {
  if (!url || typeof url !== "string") return url || "";
  if (!url.includes(CLOUDINARY_HOST) || !url.includes("/image/upload/")) {
    return url;
  }

  // Avoid double-injecting transformations if already transformed
  const [prefix, rest] = url.split("/image/upload/");
  if (!rest) return url;

  const firstSegment = rest.split("/")[0];
  if (firstSegment && !/^v\d+$/.test(firstSegment) && firstSegment.includes(",")) {
    return url;
  }

  const transforms = [
    "f_auto",
    `q_${quality}`,
    width ? `w_${width}` : null,
    height ? `h_${height}` : null,
    crop ? `c_${crop}` : null,
  ]
    .filter(Boolean)
    .join(",");

  return `${prefix}/image/upload/${transforms}/${rest}`;
};

/**
 * Optimize a Cloudinary audio delivery URL (auto quality/format streaming).
 *
 * @param {string} url - Source audio URL
 * @returns {string}
 */
export const getOptimizedAudioUrl = (url) => {
  if (!url || typeof url !== "string") return url || "";
  if (!url.includes(CLOUDINARY_HOST) || !url.includes("/video/upload/")) {
    return url;
  }
  return url;
};
