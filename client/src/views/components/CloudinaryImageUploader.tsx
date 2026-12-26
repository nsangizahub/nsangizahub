import { useId, useRef, useState } from 'react';
import { Cloud, ImagePlus, Link2, Loader2, Trash2 } from 'lucide-react';
import { optimizeCloudinaryUrl, uploadImageToCloudinary } from '../../services/cloudinary';

interface CloudinaryImageUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  maxWidth?: number;
  aspectClass?: string;
  compact?: boolean;
}

export function CloudinaryImageUploader({
  label,
  value,
  onChange,
  folder = 'nsangiza-hub',
  maxWidth = 1200,
  aspectClass = 'aspect-[16/9]',
  compact = false,
}: CloudinaryImageUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setStatusNote(null);
    setUploading(true);
    try {
      const result = await uploadImageToCloudinary(file, {
        folder,
        maxWidth,
      });
      onChange(result.url);
      const kb = Math.max(1, Math.round(result.bytes / 1024));
      setStatusNote(
        result.source === 'cloudinary'
          ? `Uploaded & optimized (${kb} KB).`
          : `Image optimized & saved (${kb} KB).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to upload image. Try another file.'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={`${inputId}-file`}
          className="text-[12.5px] font-medium text-[#173812]"
        >
          {label}
        </label>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4a5e48]">
          <Cloud className="h-3.5 w-3.5 text-[#458f38]" aria-hidden="true" />
          Image upload
        </span>
      </div>

      <div className={`flex ${compact ? 'flex-row items-center gap-3' : 'flex-col gap-2.5'}`}>
        {value ? (
          <div
            className={`relative overflow-hidden rounded-[8px] border border-[#d6e8d5] bg-[#f4fbf3] ${
              compact ? 'h-16 w-16 shrink-0' : `${aspectClass} w-full max-w-[340px]`
            }`}
          >
            <img
              src={optimizeCloudinaryUrl(value, maxWidth)}
              alt={label}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center"
            />
          </div>
        ) : (
          <div
            className={`flex items-center justify-center rounded-[8px] border border-dashed border-[#c7dfc6] bg-[#f7fcf6] text-[#5e745c] ${
              compact ? 'h-16 w-16 shrink-0' : `${aspectClass} max-h-[140px] w-full max-w-[340px]`
            }`}
          >
            <ImagePlus className={compact ? 'h-5 w-5' : 'h-7 w-7'} aria-hidden="true" />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            id={`${inputId}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => void handleFileChange(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#173812] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#102a0c] disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {uploading ? 'Optimizing...' : value ? 'Change Image' : 'Upload Image'}
          </button>
          <button
            type="button"
            onClick={() => setShowUrlInput((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#173812] hover:bg-[#f4fbf3]"
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            URL
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setStatusNote(null);
              }}
              aria-label={`Remove ${label}`}
              className="inline-flex cursor-pointer items-center justify-center rounded-[6px] border border-[#e5d2d2] px-2 py-1.5 text-[12px] text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {showUrlInput && (
        <>
          <label htmlFor={`${inputId}-url`} className="sr-only">
            {label} image URL
          </label>
          <input
            id={`${inputId}-url`}
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://res.cloudinary.com/.../image/upload/..."
            className="h-[36px] w-full rounded-[6px] border border-[#cfe2ce] bg-white px-3 text-[12.5px] focus:border-[#5db14d] focus:outline-none"
          />
        </>
      )}

      {statusNote && (
        <p role="status" className="text-[11.5px] font-medium text-[#3d7b32]">
          {statusNote}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[11.5px] font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
