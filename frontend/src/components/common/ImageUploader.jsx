import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Trash2, UploadCloud, AlertCircle, CheckCircle2 } from 'lucide-react';
import { getOptimizedImageUrl, uploadImageToImageKit, validateClientImageFile } from '../../utils/imagekit';

export default function ImageUploader({
  value = '',
  fileId = '',
  folder = 'general',
  category = 'General',
  label = 'Upload Image',
  hint = 'JPG, PNG or WebP up to 5MB',
  aspectClass = 'aspect-[4/3]',
  roundedClass = 'rounded-xl',
  previewVariant = 'card', // 'card' | 'avatar'
  vendorId = null,
  eventId = null,
  isPublic = false,
  onUploaded,
  onRemove,
  compact = false,
}) {
  const inputId = useId();
  const fileInputRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setStatusMessage('');

    try {
      validateClientImageFile(file, folder);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl(localUrl);
      setSelectedFile(file);
      setProgress(0);
    } catch (err) {
      setError(err.message || 'Invalid image selected.');
      e.target.value = '';
    }
  };

  const handleConfirmUpload = async () => {
    if (!selectedFile) return;
    setError('');
    setUploading(true);
    setProgress(5);
    try {
      const result = await uploadImageToImageKit(selectedFile, {
        folder,
        category,
        vendorId,
        eventId,
        replaceFileId: fileId || null,
        isPublic,
        onProgress: setProgress,
      });
      setStatusMessage(result.duplicate ? 'Image matched existing upload.' : 'Uploaded to ImageKit.');
      setSelectedFile(null);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (typeof onUploaded === 'function') {
        await onUploaded(result);
      }
    } catch (err) {
      setError(err.message || 'Image upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleCancelPreview = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
    setSelectedFile(null);
    setError('');
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const activeImage = previewUrl || getOptimizedImageUrl(value, { width: 640 });

  return (
    <div className="space-y-3">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[#171717]">
          {label}
        </label>
      )}

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        onChange={handleFileChange}
        className="sr-only"
      />

      {previewVariant === 'avatar' ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-[#C9A66B]/60 bg-[#EAE2D5] shrink-0 flex items-center justify-center">
            {activeImage ? (
              <img
                src={activeImage}
                alt="Profile preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <ImagePlus className="w-7 h-7 text-[#77716A]" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-lg border border-[#E9E2D8] bg-[#FFFFFF] text-xs font-medium text-[#171717] hover:border-[#C9A66B] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
                <span>{value || previewUrl ? 'Change Photo' : 'Choose Photo'}</span>
              </button>

              {selectedFile && (
                <>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleConfirmUpload}
                    className="min-h-[40px] px-4 rounded-lg bg-[#171717] text-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#2b2b2b] cursor-pointer disabled:opacity-50"
                  >
                    <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploading ? `Uploading ${progress}%` : 'Save Photo'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleCancelPreview}
                    className="min-h-[40px] px-3 rounded-lg text-xs text-[#77716A] hover:text-[#171717] cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              )}

              {!selectedFile && value && typeof onRemove === 'function' && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={onRemove}
                  className="min-h-[40px] px-3 rounded-lg text-xs text-[#8A2C2C] hover:bg-[#8A2C2C]/10 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#77716A]">{hint}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeImage ? (
            <div className={`relative overflow-hidden border border-[#E9E2D8] bg-[#EAE2D5]/50 ${aspectClass} ${roundedClass} ${compact ? 'max-w-xs' : ''}`}>
              <img
                src={activeImage}
                alt={label}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#171717]/75 to-transparent flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[34px] px-3 rounded-md bg-[#FFFFFF]/95 text-[#171717] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Replace</span>
                </button>
                {typeof onRemove === 'function' && !selectedFile && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={onRemove}
                    className="min-h-[34px] px-2.5 rounded-md bg-[#8A2C2C] text-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className={`w-full border border-dashed border-[#C9A66B] bg-[#F8F5EF]/70 hover:bg-[#EAE2D5]/40 transition-colors p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer ${roundedClass}`}
            >
              <UploadCloud className="w-6 h-6 text-[#C9A66B]" aria-hidden="true" />
              <span className="text-xs font-medium text-[#171717]">Tap to choose an image</span>
              <span className="text-[11px] text-[#77716A]">{hint}</span>
            </button>
          )}

          {selectedFile && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={handleConfirmUpload}
                className="min-h-[40px] px-4 rounded-lg bg-[#171717] text-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{uploading ? `Uploading ${progress}%` : 'Upload Image'}</span>
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={handleCancelPreview}
                className="min-h-[40px] px-3 rounded-lg border border-[#E9E2D8] text-xs text-[#77716A] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {uploading && (
        <div className="space-y-1">
          <progress
            value={progress}
            max={100}
            aria-label="Image upload progress"
            className="utsava-progress w-full h-2"
          />
          <p role="status" aria-live="polite" className="text-[11px] text-[#77716A]">
            Uploading to ImageKit... {progress}%
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-[#8A2C2C] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {statusMessage && !error && !uploading && (
        <p role="status" className="text-xs text-[#2E6F40] flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </p>
      )}
    </div>
  );
}
