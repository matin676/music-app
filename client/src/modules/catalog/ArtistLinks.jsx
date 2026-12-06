import { useNavigate } from "react-router-dom";
import { getSongArtists } from "@/utils/displayUtils";

const ArtistLinks = ({ song, className = "", linkClassName = "" }) => {
  const navigate = useNavigate();
  const artists = getSongArtists(song);

  if (artists.length === 0) {
    return <span className={className}>Unknown Artist</span>;
  }

  return (
    <span className={`truncate ${className}`}>
      {artists.map((artist, idx) => (
        <span key={artist._id || `${artist.name}-${idx}`}>
          {idx > 0 && ", "}
          {artist._id ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/artist/${artist._id}`);
              }}
              className={`hover:underline hover:text-amber-300 transition-colors text-left cursor-pointer ${linkClassName}`}
            >
              {artist.name}
            </button>
          ) : (
            <span>{artist.name}</span>
          )}
        </span>
      ))}
    </span>
  );
};

export default ArtistLinks;
