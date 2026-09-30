import React, { useRef, useState } from 'react';
import { Upload, X, Camera, RefreshCw, CheckCircle, Image as ImageIcon } from 'lucide-react';

export type ImageUploaderShape = 'circle' | 'square' | 'banner';

export interface UniversalImageUploaderProps {
  value?: string;
  onChange: (dataUrl: string) => void;
  onRemove?: () => void;
  label?: string;
  placeholderText?: string;
  shape?: ImageUploaderShape;
  size?: 'sm' | 'md' | 'lg';
  maxDimension?: number;
  quality?: number;
  aspectRatio?: number; // e.g., 1 for square/circle, 16/9 for banner
  className?: string;
  helperText?: string;
  disabled?: boolean;
}

/**
 * Universal Image Uploader for CricSphere
 * - Device file/gallery picker
 * - Automatic canvas center-crop, resize & compression
 * - High visual fidelity with lightweight Data URL storage
 * - Supports Circle (avatars), Square (logos/crests), and Banner (16:9)
 */
export const UniversalImageUploader: React.FC<UniversalImageUploaderProps> = ({
  value,
  onChange,
  onRemove,
  label,
  placeholderText = 'Tap to upload image',
  shape = 'square',
  size = 'md',
  maxDimension = 400,
  quality = 0.85,
  aspectRatio,
  className = '',
  helperText,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Determine target aspect ratio based on shape if not explicitly provided
  const targetAspectRatio =
    aspectRatio !== undefined
      ? aspectRatio
      : shape === 'banner'
      ? 16 / 9
      : 1; // 1:1 for square or circle

  const handleContainerClick = () => {
    if (disabled || isProcessing) return;
    fileInputRef.current?.click();
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }

    setErrorMessage(null);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onerror = () => {
      setIsProcessing(false);
      setErrorMessage('Failed to read image file.');
    };

    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (!result) {
        setIsProcessing(false);
        return;
      }

      const img = new Image();
      img.onerror = () => {
        setIsProcessing(false);
        setErrorMessage('Unable to process the selected image.');
      };

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            // Fallback to raw data url if canvas not supported
            onChange(result);
            setIsProcessing(false);
            return;
          }

          const imgWidth = img.naturalWidth || img.width;
          const imgHeight = img.naturalHeight || img.height;

          // Compute crop dimensions based on target aspect ratio
          let sourceX = 0;
          let sourceY = 0;
          let sourceWidth = imgWidth;
          let sourceHeight = imgHeight;

          const currentAspect = imgWidth / imgHeight;

          if (currentAspect > targetAspectRatio) {
            // Image is wider than desired aspect ratio: crop horizontal sides
            sourceWidth = imgHeight * targetAspectRatio;
            sourceX = (imgWidth - sourceWidth) / 2;
          } else {
            // Image is taller than desired aspect ratio: crop vertical top/bottom
            sourceHeight = imgWidth / targetAspectRatio;
            sourceY = (imgHeight - sourceHeight) / 2;
          }

          // Compute canvas output dimensions constrained by maxDimension
          let destWidth = maxDimension;
          let destHeight = maxDimension / targetAspectRatio;

          if (shape === 'banner') {
            destWidth = Math.min(800, maxDimension * 2);
            destHeight = destWidth / targetAspectRatio;
          } else {
            // Keep maximum output bounded for square/circle
            destWidth = Math.min(maxDimension, 500);
            destHeight = destWidth;
          }

          canvas.width = Math.round(destWidth);
          canvas.height = Math.round(destHeight);

          // Enhance rendering quality
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Draw the cropped and scaled image onto the canvas
          ctx.drawImage(
            img,
            sourceX,
            sourceY,
            sourceWidth,
            sourceHeight,
            0,
            0,
            canvas.width,
            canvas.height
          );

          // Export as compressed WebP if supported, fallback to JPEG
          let compressedDataUrl = '';
          try {
            compressedDataUrl = canvas.toDataURL('image/webp', quality);
            if (!compressedDataUrl.startsWith('data:image/webp')) {
              compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
            }
          } catch {
            compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          onChange(compressedDataUrl);
          setIsProcessing(false);
        } catch (err) {
          console.error('Image processing error:', err);
          // Fallback to raw result if canvas processing fails
          onChange(result);
          setIsProcessing(false);
        }
      };

      img.src = result;
    };

    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    // Clear input so same file can be re-selected if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || isProcessing) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onRemove) {
      onRemove();
    } else {
      onChange('');
    }
  };

  // Dimensions & styling per shape and size
  const getContainerDimensions = () => {
    if (shape === 'banner') {
      return 'w-full h-32 sm:h-40 rounded-2xl';
    }
    if (shape === 'circle') {
      switch (size) {
        case 'sm':
          return 'w-16 h-16 rounded-full';
        case 'lg':
          return 'w-28 h-28 sm:w-32 sm:h-32 rounded-full';
        case 'md':
        default:
          return 'w-20 h-20 sm:w-24 sm:h-24 rounded-full';
      }
    }
    // square
    switch (size) {
      case 'sm':
        return 'w-16 h-16 rounded-xl';
      case 'lg':
        return 'w-28 h-28 sm:w-32 sm:h-32 rounded-2xl';
      case 'md':
      default:
        return 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl';
    }
  };

  const roundedStyle =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'banner'
      ? 'rounded-2xl'
      : 'rounded-2xl';

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
            {label}
          </label>
          {value && (
            <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> Set
            </span>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />

      <div className="flex items-center gap-3">
        {/* Main Tappable Box */}
        <div
          onClick={handleContainerClick}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative group overflow-hidden border-2 cursor-pointer transition-all flex items-center justify-center select-none shrink-0 ${getContainerDimensions()} ${
            isDragOver
              ? 'border-emerald-400 bg-emerald-500/10 scale-102'
              : value
              ? 'border-emerald-500/50 hover:border-emerald-400 bg-slate-950 shadow-md'
              : 'border-dashed border-slate-700 hover:border-emerald-500/80 bg-slate-900/60 hover:bg-slate-900/90'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          {value ? (
            <>
              <img
                src={value}
                alt="Selected"
                className={`w-full h-full object-cover ${roundedStyle}`}
              />
              {/* Hover/Tap Overlay */}
              <div
                className={`absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white p-1 text-center ${roundedStyle}`}
              >
                <RefreshCw className="w-5 h-5 text-emerald-400 mb-1 animate-spin-slow" />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Change
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400 group-hover:text-emerald-300 transition-colors">
              {shape === 'circle' ? (
                <Camera className="w-6 h-6 mb-1 text-slate-400 group-hover:text-emerald-400 transition" />
              ) : shape === 'banner' ? (
                <ImageIcon className="w-7 h-7 mb-1 text-slate-400 group-hover:text-emerald-400 transition" />
              ) : (
                <Upload className="w-6 h-6 mb-1 text-slate-400 group-hover:text-emerald-400 transition" />
              )}
              <span className="text-[10px] sm:text-[11px] font-bold leading-tight line-clamp-2 px-1">
                {placeholderText}
              </span>
            </div>
          )}

          {/* Processing Spinner Overlay */}
          {isProcessing && (
            <div
              className={`absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center text-emerald-400 z-10 ${roundedStyle}`}
            >
              <RefreshCw className="w-6 h-6 animate-spin mb-1" />
              <span className="text-[10px] font-bold uppercase">Optimizing</span>
            </div>
          )}
        </div>

        {/* Info & Secondary Action Buttons (When not banner or beside container) */}
        {shape !== 'banner' && (
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleContainerClick}
                disabled={disabled || isProcessing}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                <span>{value ? 'Choose Another' : 'Browse Gallery'}</span>
              </button>

              {value && (
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={disabled || isProcessing}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition flex items-center gap-1 active:scale-95"
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-400 leading-tight">
              {helperText ||
                (shape === 'circle'
                  ? 'Headshot photo automatically cropped & centered.'
                  : 'Auto-resized & compressed into crisp high-res format.')}
            </p>
          </div>
        )}

        {/* Banner Actions Bar */}
        {shape === 'banner' && value && (
          <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
            <button
              type="button"
              onClick={handleContainerClick}
              className="p-1.5 rounded-lg bg-slate-900/80 backdrop-blur-md text-white hover:bg-slate-800 transition"
              title="Replace Banner"
            >
              <RefreshCw className="w-4 h-4 text-emerald-400" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg bg-rose-950/80 backdrop-blur-md text-rose-300 hover:bg-rose-900 transition"
              title="Remove Banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {errorMessage && (
        <p className="text-xs text-rose-400 font-semibold mt-1">
          {errorMessage}
        </p>
      )}
    </div>
  );
};
