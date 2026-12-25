export interface UploadedImageResult {
  url: string;
  source: 'cloudinary' | 'local';
  optimized: boolean;
  bytes: number;
  width?: number;
  height?: number;
  publicId?: string;
}

/**
 * Automatically injects Cloudinary CDN optimization parameters (f_auto,q_auto,w_*,c_limit)
 * so uploaded images load fast on both mobile and desktop. Non-Cloudinary URLs are returned as-is.
 */
export function optimizeCloudinaryUrl(url: string, maxWidth = 1200): string {
  if (!url) return url;
  const marker = '/image/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marker)) {
    return url;
  }
  const idx = url.indexOf(marker);
  const after = url.slice(idx + marker.length);
  // Avoid double-injecting transformations if already present
  if (/^(f_auto|q_auto|w_\d+|c_)/.test(after)) {
    return url;
  }
  const safeWidth = Math.max(160, Math.min(2000, Math.round(maxWidth)));
  return `${url.slice(0, idx + marker.length)}f_auto,q_auto,w_${safeWidth},c_limit/${after}`;
}

/**
 * Compresses and resizes an image file client-side before uploading so transfers
 * feel instantaneous and previews stay compact.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.82
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not available in this browser.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Failed to compress image.'));
        },
        mimeType,
        quality
      );
    });

    const dataUrl = canvas.toDataURL(mimeType, quality);
    return { blob, dataUrl, width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Uploads a compressed image to the backend, which signs and forwards it to
 * Cloudinary. No Cloudinary credentials or unsigned presets exist in the client.
 */
export async function uploadImageToCloudinary(
  file: File,
  options?: { folder?: string; maxWidth?: number; quality?: number }
): Promise<UploadedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  const { apiClient } = await import('./apiClient');

  const maxWidth = options?.maxWidth ?? 1200;
  const quality = options?.quality ?? 0.82;
  const compressed = await compressImageFile(file, maxWidth, quality);

  const ext = compressed.blob.type === 'image/webp' ? 'webp' : 'jpg';
  const fileToSend = new File([compressed.blob], `nsangiza-upload-${Date.now()}.${ext}`, {
    type: compressed.blob.type,
  });

  const uploaded = await apiClient.uploadImage(fileToSend, options?.folder ?? 'nsangiza-hub');
  if (uploaded.url) {
    return {
      url: optimizeCloudinaryUrl(uploaded.url, maxWidth),
      source: 'cloudinary',
      optimized: true,
      bytes: uploaded.bytes ?? compressed.blob.size,
      width: uploaded.width ?? compressed.width,
      height: uploaded.height ?? compressed.height,
      publicId: uploaded.publicId,
    };
  }

  return {
    url: compressed.dataUrl,
    source: 'local',
    optimized: false,
    bytes: compressed.blob.size,
    width: compressed.width,
    height: compressed.height,
  };
}
