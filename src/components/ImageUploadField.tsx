import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { prepareMenuImage } from '../firebase/menuImages';
import { Button } from './ui';

export interface ImageUploadFieldProps {
  id?: string;
  label?: string;
  value?: string;
  onChange: (nextUrl: string) => void;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  id = 'food-image-upload',
  label = 'Food Image',
  value = '',
  onChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [imgBroken, setImgBroken] = useState(false);

  const isDataUrl = value.startsWith('data:');

  const processFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setError('');
    setImgBroken(false);
    try {
      const compressed = await prepareMenuImage(file);
      onChange(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    void processFile(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-medium text-[var(--color-text-muted)]">
          {label}
        </label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setError('');
              setImgBroken(false);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-danger)] hover:underline cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Remove image
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        id={id}
        type="file"
        accept="image/*"
        disabled={uploading}
        onChange={(e) => void processFile(e.target.files?.[0])}
        className="sr-only"
      />

      {/* Preview + Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex items-center gap-3.5 p-3 rounded-[10px] border-2 border-dashed transition-colors ${
          dragging
            ? 'border-[var(--color-accent)] bg-[#eff6ff]'
            : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-input)]'
        }`}
      >
        {/* Thumbnail Preview Box */}
        <div className="w-16 h-16 rounded-[8px] border border-[var(--color-border)] bg-white shrink-0 overflow-hidden flex items-center justify-center">
          {uploading ? (
            <Loader2 className="w-5 h-5 animate-spin text-[var(--color-accent)]" />
          ) : value && !imgBroken ? (
            <img
              src={value}
              alt="Food preview"
              onError={() => setImgBroken(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImagePlus className="w-6 h-6 text-[var(--color-text-muted)]/60" />
          )}
        </div>

        {/* Upload Controls */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="xs"
              variant="primary"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              {uploading ? 'Optimizing...' : value ? 'Replace Image' : 'Choose Image'}
            </Button>
            {isDataUrl && (
              <span className="text-[11px] font-medium text-[var(--color-success)]">
                Optimized & ready
              </span>
            )}
          </div>
          <p className="text-[11px] text-[var(--color-text-muted)] leading-snug">
            Drag & drop or click to upload PNG, JPG, or WebP (max 10 MB, auto-compressed).
          </p>
        </div>
      </div>

      {imgBroken && value && (
        <p role="alert" className="text-xs text-[var(--color-warning)]">
          Could not load preview from this image.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
};
