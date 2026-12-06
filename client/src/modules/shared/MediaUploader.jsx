import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { uploadApi } from "@/services/api";
import { detectAudioDurationFromUrl } from "@/utils/catalogValidation";

export const MediaLoader = ({ progress = 0 }) => (
  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
    <div className="w-12 h-12 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
    {Math.round(progress) > 0 && (
      <p className="text-sm font-bold text-amber-400">{Math.round(progress)}%</p>
    )}
  </div>
);

const MediaDropzone = ({
  mediaType = "image",
  value,
  initialUrl = null,
  onChange,
  onDurationDetected,
  onLoadingChange,
  label,
  hint,
  aspectClass = "w-full h-56",
  circular = false,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef(null);
  const unsavedUploadsRef = useRef(new Set());

  const setBusy = (busy) => {
    setIsLoading(busy);
    onLoadingChange?.(busy);
  };

  const cleanupUnsavedIfNeeded = async (url) => {
    if (!url || url === initialUrl || !unsavedUploadsRef.current.has(url)) {
      return;
    }
    unsavedUploadsRef.current.delete(url);
    const resourceType = mediaType === "image" ? "image" : "video";
    await uploadApi.deleteAsset(url, resourceType).catch(() => {});
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previousValue = value;
    setBusy(true);
    setProgress(0);

    try {
      const response =
        mediaType === "image"
          ? await uploadApi.uploadImage(file, setProgress)
          : await uploadApi.uploadAudio(file, setProgress);

      const newUrl = response.secure_url;
      unsavedUploadsRef.current.add(newUrl);

      if (previousValue && previousValue !== newUrl) {
        cleanupUnsavedIfNeeded(previousValue);
      }

      onChange(newUrl);

      if (mediaType === "audio" && onDurationDetected) {
        if (response.duration && Number.isFinite(Number(response.duration))) {
          onDurationDetected(Math.round(Number(response.duration)));
        } else {
          const detected = await detectAudioDurationFromUrl(newUrl);
          if (detected) onDurationDetected(detected);
        }
      }

      toast.success(
        mediaType === "image"
          ? "Image uploaded successfully"
          : "Audio uploaded successfully",
      );
    } catch (error) {
      toast.error(error?.message || "Upload failed");
    } finally {
      setBusy(false);
      setProgress(0);
      if (e.target) e.target.value = "";
    }
  };

  const handleClear = async () => {
    const current = value;
    onChange(null);
    if (mediaType === "audio") {
      onDurationDetected?.(null);
    }
    await cleanupUnsavedIfNeeded(current);
  };

  const containerRadius = circular ? "rounded-full" : "rounded-2xl";

  return (
    <div
      className={`bg-[#12121a] ${aspectClass} ${containerRadius} border-2 border-dashed border-white/15 hover:border-amber-500/60 transition-all relative overflow-hidden group`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={mediaType === "image" ? "image/*" : "audio/*"}
        className="hidden"
        onChange={handleFileChange}
        disabled={isLoading}
      />

      {isLoading ? (
        <MediaLoader progress={progress} />
      ) : !value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <span className="material-symbols-outlined text-4xl text-zinc-400 group-hover:text-amber-400 transition-colors">
            {mediaType === "image" ? "cloud_upload" : "audio_file"}
          </span>
          <p className="text-sm font-semibold text-white">
            {label ||
              (mediaType === "image"
                ? "Click to upload image"
                : "Click to upload audio")}
          </p>
          {hint && <p className="text-xs text-zinc-400">{hint}</p>}
        </button>
      ) : mediaType === "image" ? (
        <div className="relative w-full h-full">
          <img
            src={value}
            alt="Media preview"
            className={`w-full h-full object-cover ${containerRadius}`}
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-label="Replace image"
              className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-sm flex items-center gap-1 transition-colors"
            >
              <span className="material-symbols-outlined text-base">
                swap_horiz
              </span>
              Replace
            </button>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Remove image"
              className="p-2 rounded-full bg-red-500/90 hover:bg-red-500 text-white flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-base">delete</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="relative w-full h-full flex flex-col items-center justify-center gap-3 p-4">
          <audio src={value} controls className="w-full max-w-full z-10" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-label="Replace audio"
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
            >
              <span className="material-symbols-outlined text-sm">
                swap_horiz
              </span>
              Replace Audio
            </button>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Remove audio"
              className="p-2 rounded-full bg-red-500/90 hover:bg-red-500 text-white flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-base">delete</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaDropzone;
