import { Volume2, VolumeX } from 'lucide-react';

interface MuteButtonProps {
  readonly isMuted: boolean;
  readonly onToggle: () => void;
}

export function MuteButton({ isMuted, onToggle }: MuteButtonProps) {
  return (
    <button
      type="button"
      data-mute-control="true"
      onClick={(event) => {
        onToggle();
        if (event.detail > 0) {
          event.currentTarget.blur();
        }
      }}
      aria-label={isMuted ? 'Unmute background audio' : 'Mute background audio'}
      aria-pressed={isMuted}
      className="fixed top-4 right-4 z-50 flex h-11 w-11 items-center justify-center bg-transparent border-0 p-0 text-white mix-blend-difference opacity-80 transition-opacity duration-150 hover:opacity-100 focus:outline-none focus-visible:opacity-100 focus-visible:scale-110 cursor-pointer select-none"
    >
      {isMuted ? (
        <VolumeX className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
      ) : (
        <Volume2 className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
      )}
    </button>
  );
}
