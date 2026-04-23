import { useRef, useEffect } from "react";
import PropTypes from "prop-types";
import { Play, Pause, Volume2 } from "lucide-react";

export default function NewsAnchorAvatar({ audioUrl, isPlaying, onPlayingChange, onPlaybackError, volume }) {
  const video = useRef(null);
  const audio = useRef(null);

  useEffect(() => {
    audio.current.volume = volume / 100;
  }, [volume]);

  function stopAnimation() {
    video.current.pause();
    onPlayingChange(false);
  }

  async function togglePlayback() {
    if (isPlaying) {
      audio.current.pause();
      stopAnimation();
      return;
    }
    try {
      await audio.current.play();
    } catch {
      onPlaybackError("The recording could not be played.");
      return;
    }
    video.current.play().catch(() => {});
    onPlayingChange(true);
  }

  return (
    <div className="relative w-full h-full">
      <audio
        ref={audio}
        src={audioUrl || undefined}
        preload="auto"
        onEnded={stopAnimation}
        onPause={stopAnimation}
      />
      <div className="aspect-video bg-[#0b0b1a] rounded-2xl overflow-hidden relative flex items-center justify-center">
        <video ref={video} src="/anchor_video.mp4" loop muted playsInline preload="auto"
          className="w-full h-full object-cover" poster="/avatars/idle.png" />
        {audioUrl && (
          <button onClick={togglePlayback}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500/90 hover:bg-cyan-500 text-black font-semibold text-sm">
            {isPlaying ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Play News</>}
          </button>
        )}
        {isPlaying && (
          <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/50">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs text-white/60 font-medium">Playing</span>
          </div>
        )}
      </div>
    </div>
  );
}

NewsAnchorAvatar.propTypes = {
  audioUrl: PropTypes.string,
  isPlaying: PropTypes.bool.isRequired,
  onPlayingChange: PropTypes.func.isRequired,
  onPlaybackError: PropTypes.func.isRequired,
  volume: PropTypes.number.isRequired,
};
