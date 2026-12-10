/**
 * Public frontend configuration.
 * Only non-secret public identifiers and endpoints are read here via Vite's `VITE_*` env vars.
 * Never place AWS access keys, secret keys, or IAM credentials in frontend code.
 */

export const AWS_CONFIG = {
  region: import.meta.env.VITE_AWS_REGION || 'ap-south-1',
  cloudfrontUrl: (
    import.meta.env.VITE_CLOUDFRONT_URL || 'https://d2ctgkyt6k7su.cloudfront.net'
  ).replace(/\/+$/, ''),
  // When empty in local dev, Vite proxies `/api/*` to the local Express server (http://localhost:3001).
  // In production (Vercel/Netlify), set VITE_API_BASE_URL to your AWS API Gateway invoke URL.
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, ''),
  maxFileSizeMB: Number(import.meta.env.VITE_MAX_FILE_SIZE_MB || 5),
  inputBucketDisplay: 'suvo-img-resizer-input-20261202-7391',
  outputBucketDisplay: 'suvo-img-resizer-output-20261202-7391',
  lambdaFunctionDisplay: 'SuvoImageResizerFn',
  cloudfrontDistributionDisplay: 'SuvoImageResizer-CDN',
  maxDimensions: '800 × 800 px',
  jpegQuality: 85,
};

export const MAX_FILE_SIZE_BYTES = AWS_CONFIG.maxFileSizeMB * 1024 * 1024;

export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];
export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
