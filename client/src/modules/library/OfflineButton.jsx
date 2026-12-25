/**
 * Offline Download Button Component
 */
import React from "react";

const OfflineButton = ({
  isOffline,
  isDownloading,
  progress,
  onDownload,
  onRemove,
  isSupported,
  size = "md",
  showLabel = false,
}) => {
  if (!isSupported) {
    return (
      <div
        className="text-zinc-500 flex items-center gap-1"
        title="Offline not supported in this browser"
      >
        <span className="material-symbols-outlined text-lg">cloud_off</span>
        {showLabel && <span className="text-xs">Not supported</span>}
      </div>
    );
  }

  const sizeClasses = {
    sm: "w-8 h-8 text-sm",
    md: "w-11 h-11 text-lg",
    lg: "w-12 h-12 text-xl",
  };

  if (isDownloading) {
    return (
      <div className="flex items-center gap-2">
        <div
          className={`${sizeClasses[size]} rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-400 animate-pulse flex items-center justify-center`}
        >
          <span className="material-symbols-outlined animate-spin text-[18px]">
            downloading
          </span>
        </div>
        {showLabel && (
          <div className="flex flex-col">
            <span className="text-xs text-zinc-400">
              {Math.round(progress)}%
            </span>
          </div>
        )}
      </div>
    );
  }

  if (isOffline) {
    return (
      <button
        type="button"
        onClick={onRemove}
        className={`${sizeClasses[size]} rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-red-500/15 hover:border-red-500/30 hover:text-red-400 transition-colors flex items-center justify-center group`}
        title="Available offline - click to remove"
      >
        <span className="material-symbols-outlined text-[18px] group-hover:hidden">
          offline_pin
        </span>
        <span className="material-symbols-outlined text-[18px] hidden group-hover:block">
          cloud_off
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onDownload}
      className={`${sizeClasses[size]} rounded-full bg-surface-card hover:bg-surface-high border border-white/9 text-zinc-300 hover:text-white transition-colors flex items-center justify-center cursor-pointer`}
      title="Save for offline playback"
    >
      <span className="material-symbols-outlined text-[18px]">download</span>
    </button>
  );
};

export default OfflineButton;
