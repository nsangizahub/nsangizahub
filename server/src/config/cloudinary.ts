import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from '../config/env.js';
import { HttpError } from '../utils/http.js';

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  bytes?: number;
  format?: string;
}

export function configureCloudinary(): void {
  if (!isCloudinaryConfigured()) return;
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export async function uploadImageBuffer(
  buffer: Buffer,
  folder?: string
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured()) {
    throw new HttpError(
      503,
      'Image storage is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }
  const safeFolder = (folder ?? 'uploads').replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 80);

  const result = await new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.cloudinary.folder}/${safeFolder || 'uploads'}`,
        resource_type: 'image',
        transformation: [{ width: 1600, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      },
      (error, uploaded) => {
        if (error || !uploaded) {
          reject(new HttpError(502, 'Cloudinary upload failed.'));
          return;
        }
        resolve({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          width: uploaded.width,
          height: uploaded.height,
          bytes: uploaded.bytes,
          format: uploaded.format,
        });
      }
    );
    stream.end(buffer);
  });

  return result;
}

const DOCUMENT_MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export async function uploadDocumentBuffer(
  buffer: Buffer,
  fileName: string,
  folder?: string,
  mimeType?: string
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured()) {
    throw new HttpError(
      503,
      'Document storage is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }
  const safeFolder = (folder ?? 'documents').replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 120);
  const extensionMatch = fileName.toLowerCase().match(/\.(pdf|jpe?g|png|webp)$/);
  const extension = extensionMatch
    ? `.${extensionMatch[1] === 'jpeg' ? 'jpg' : extensionMatch[1]}`
    : (DOCUMENT_MIME_EXTENSIONS[(mimeType ?? '').toLowerCase()] ?? '');
  const baseName =
    fileName
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70) || 'document';
  const publicId = `${Date.now()}-${baseName}${extension}`;

  const result = await new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.cloudinary.folder}/${safeFolder || 'documents'}`,
        public_id: publicId,
        resource_type: 'raw',
      },
      (error, uploaded) => {
        if (error || !uploaded) {
          reject(new HttpError(502, 'Cloudinary document upload failed.'));
          return;
        }
        resolve({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          bytes: uploaded.bytes,
          format: uploaded.format,
        });
      }
    );
    stream.end(buffer);
  });

  return result;
}

export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!isCloudinaryConfigured() || !publicId) return;
  await cloudinary.uploader.destroy(publicId);
}
