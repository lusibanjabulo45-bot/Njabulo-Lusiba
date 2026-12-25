interface PlayingEqualizerProps {
  isPlaying: boolean;
  className?: string;
}

/**
 * Compact 3-bar gold live equalizer reusing `.waveform-bar-anim` from index.css.
 * Shows smooth subtle movement only when audio is actively playing.
 */
export function PlayingEqualizer({isPlaying, className = ''}: PlayingEqualizerProps) {
  if (!isPlaying) return null;
  return (
    <span
      aria-label="Playing"
      className={`inline-flex h-3.5 shrink-0 items-end gap-[2px] ${className}`}
    >
      <span
        style={{animationDelay: '0ms'}}
        className="waveform-bar-anim h-[7px] w-[2.5px] rounded-full bg-[#FFC107]"
      />
      <span
        style={{animationDelay: '180ms'}}
        className="waveform-bar-anim h-[12px] w-[2.5px] rounded-full bg-[#F4C430]"
      />
      <span
        style={{animationDelay: '360ms'}}
        className="waveform-bar-anim h-[9px] w-[2.5px] rounded-full bg-[#FFC107]"
      />
    </span>
  );
}
