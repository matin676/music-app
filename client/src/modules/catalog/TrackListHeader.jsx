const TrackListHeader = ({
  showAlbum = false,
  durationLabel = null,
  className = "",
}) => (
  <div className={`track-list-header ${className}`}>
    <span className="text-center">#</span>
    <span className="text-left">Title</span>
    {showAlbum && <span className="hidden md:block text-left">Album</span>}
    <span className="hidden md:block text-right">Plays</span>
    <span className="flex items-center justify-end pr-0.5">
      {durationLabel ? (
        <span>{durationLabel}</span>
      ) : (
        <span
          className="material-symbols-outlined text-[16px]"
          aria-label="Duration"
        >
          schedule
        </span>
      )}
    </span>
  </div>
);

export default TrackListHeader;
