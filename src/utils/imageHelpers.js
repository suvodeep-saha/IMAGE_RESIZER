import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  AWS_CONFIG,
  MAX_FILE_SIZE_BYTES,
} from '../config/awsConfig';

/**
 * Format raw byte counts into human-readable units (B, KB, MB).
 */
export function formatBytes(bytes, decimals = 2) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(i === 0 ? 0 : decimals)} ${sizes[i]}`;
}

/**
 * Validate file extension, MIME type, and size limit (<= 5 MB).
 * Returns `{ valid: true }` or `{ valid: false, error: string }`.
 */
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected. Please choose a JPG, JPEG, or PNG image.' };
  }

  const lowerName = (file.name || '').toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = ALLOWED_MIME_TYPES.includes((file.type || '').toLowerCase());

  if (!hasAllowedExtension || !hasAllowedMime) {
    return {
      valid: false,
      error: `Unsupported file format ("${file.name}"). Please upload a JPG, JPEG, or PNG image only.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes). Please choose a valid image file.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size (${formatBytes(file.size)}) exceeds the ${AWS_CONFIG.maxFileSizeMB} MB limit. Please select a smaller image.`,
    };
  }

  return { valid: true };
}

/**
 * Read natural pixel dimensions (width & height) of an image from a local Object URL or remote URL.
 */
export function readImageDimensions(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      reject(new Error('Failed to load image dimensions.'));
    };
    img.src = src;
  });
}

/**
 * Calculate percentage reduction using:
 * Space Saved (%) = ((Original Size - Optimized Size) / Original Size) * 100
 * Explicitly handles cases where the optimized image is equal to or larger than the original.
 */
export function calculateSpaceSaved(originalSize, optimizedSize) {
  if (!originalSize || originalSize <= 0 || !Number.isFinite(optimizedSize)) {
    return {
      percentage: 0,
      isSmaller: false,
      isEqual: true,
      bytesSaved: 0,
      label: '0.0%',
    };
  }

  const rawPercent = ((originalSize - optimizedSize) / originalSize) * 100;
  const bytesSaved = originalSize - optimizedSize;

  if (bytesSaved > 0) {
    return {
      percentage: rawPercent,
      isSmaller: true,
      isEqual: false,
      bytesSaved,
      label: `${rawPercent.toFixed(1)}% smaller`,
    };
  }

  if (bytesSaved === 0) {
    return {
      percentage: 0,
      isSmaller: false,
      isEqual: true,
      bytesSaved: 0,
      label: '0.0% change',
    };
  }

  const increasePercent = Math.abs(rawPercent);
  return {
    percentage: rawPercent,
    isSmaller: false,
    isEqual: false,
    bytesSaved,
    label: `+${increasePercent.toFixed(1)}% larger (already compact)`,
  };
}

/**
 * Create a clean download filename preserving the user's original base name.
 */
export function buildDownloadFilename(originalFileName, outputKey) {
  const outputExtMatch = (outputKey || '').match(/\.(jpg|jpeg|png)$/i);
  const ext = outputExtMatch ? outputExtMatch[0].toLowerCase() : '.jpg';
  const base = (originalFileName || 'image').replace(/\.[^/.]+$/, '');
  const cleanBase = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
  return `${cleanBase}-resized${ext}`;
}
