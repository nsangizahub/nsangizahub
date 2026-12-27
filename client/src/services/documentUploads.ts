import { apiClient } from './apiClient';

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

const ALLOWED_DOCUMENT_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export interface UploadedCredentialDocument {
  url: string;
  publicId?: string;
  fileName: string;
  sizeKb: number;
  mimeType: string;
  source: string;
}

export function validateCredentialDocument(file: File): string | null {
  if (!file || file.size === 0) {
    return 'Choose a non-empty credential document to upload.';
  }
  if (!ALLOWED_DOCUMENT_MIME.has(file.type)) {
    return 'Upload a PDF, JPG, PNG, or WebP credential document.';
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return 'Credential documents must be 10 MB or smaller.';
  }
  return null;
}

export async function uploadCredentialDocument(
  file: File
): Promise<UploadedCredentialDocument> {
  const validationError = validateCredentialDocument(file);
  if (validationError) throw new Error(validationError);

  const uploaded = await apiClient.uploadDocument(file);
  if (!uploaded.url) {
    throw new Error('Document upload did not return a file URL.');
  }

  return {
    url: uploaded.url,
    publicId: uploaded.publicId,
    fileName: uploaded.fileName || file.name,
    sizeKb: uploaded.sizeKb || Math.max(1, Math.round(file.size / 1024)),
    mimeType: uploaded.mimeType || file.type,
    source: uploaded.source || 'cloudinary',
  };
}
