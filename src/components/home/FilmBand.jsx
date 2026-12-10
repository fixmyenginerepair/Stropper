import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

// The premiere film, landscape across the full width of the screen:
// a barber stropping a straight razor on a two-sided hanging strop, linen side then leather.
const FILM =
  'https://media.base44.com/videos/public/6aef7ea3490a3928d32a4982/2bfbf9d2732b6e27480f5b1ab766ea5a_Barber_Strop_Film_v2.mp4';

const POSTER =
  'https://media.base44.com/images/public/6aef7ea3490a3928d32a4982/405754d86_stropper-hero.jpg';

export default function FilmBand() {
  const [ended, setEnded] = useState(false);
  const videoRef = useRef(null);

  // The film runs once, from its opening frame to its last, then offers a replay.
  const replay = () => {
    const video = videoRef.current;
    if (!video) return;
    setEnded(false);
    video.currentTime = 0;
    video.play();
  };

  return (
    <section
      data-no-zoom
      className="relative aspect-video max-h-[560px] w-full overflow-hidden bg-navy"
    >
      <video
        ref={videoRef}
        src={FILM}
        poster={POSTER}
        autoPlay
        muted
        playsInline
        preload="metadata"
        onEnded={() => setEnded(true)}
        aria-label="A barber stropping a straight razor on a two-sided hanging strop, linen side then leather"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {ended && (
        <button
          type="button"
          onClick={replay}
          className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-navy/80 px-5 py-2.5 text-[13px] font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-oxblood"
        >
          <RotateCcw className="h-4 w-4" />
          Play the film again
        </button>
      )}
    </section>
  );
}