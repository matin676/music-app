import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { uploadApi } from "@/services/api";
import { detectAudioDurationFromUrl } from "@/utils/catalogValidation";

export const MediaLoader = ({ progress = 0 }) => (
  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 bg-surface-low">
    <div className="w-12 h-12 border-4 border-teal-500/25 border-t-teal-500 rounded-full animate-spin" />
    {Math.round(progress) > 0 && (
      <p className="text-xs font-mono font-bold text-teal-400 tabular-nums">
        {Math.round(progress)}%
      </p>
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

  const containerRadius = circular ? "rounded-full" : "rounded-[24px]";

  return (
    <div
      className={`bg-surface-low ${aspectClass} ${containerRadius} border-2 border-dashed border-white/[0.14] hover:border-teal-500/65 hover:bg-surface-card transition-all relative overflow-hidden group`}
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
          className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
        >
          <span className="w-12 h-12 rounded-full bg-surface-card border border-white/8 flex items-center justify-center text-zinc-400 group-hover:text-teal-400 group-hover:border-teal-500/35 transition-colors">
            <span className="material-symbols-outlined text-2xl">
              {mediaType === "image" ? "cloud_upload" : "audio_file"}
            </span>
          </span>
          <p className="text-sm font-semibold text-white">
            {label ||
              (mediaType === "image"
                ? "Click to upload image"
                : "Click to upload audio")}
          </p>
          {hint && <p className="text-xs text-zinc-500">{hint}</p>}
        </button>
      ) : mediaType === "image" ? (
        <div className="relative w-full h-full">
          <img
            src={value}
            alt="Media preview"
            className={`w-full h-full object-cover ${containerRadius}`}
          />
          <div className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-label="Replace image"
              className="px-3.5 py-1.5 rounded-full bg-surface-card/90 hover:bg-teal-500 hover:text-black text-white border border-white/15 text-xs font-bold backdrop-blur-md flex items-center gap-1 transition-colors cursor-pointer"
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
              className="w-9 h-9 rounded-full bg-red-500/90 hover:bg-red-500 text-white flex items-center justify-center transition-colors cursor-pointer"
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
              className="px-4 py-1.5 rounded-full bg-surface-card hover:bg-surface-high border border-white/12 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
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
              className="w-8 h-8 rounded-full bg-red-500/90 hover:bg-red-500 text-white flex items-center justify-center transition-colors cursor-pointer"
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
