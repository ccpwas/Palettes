import { AUDIO_PLAYLIST, VIDEO_POSTERS } from './data/media';
import { HorizontalGallery } from './components/HorizontalGallery';
import { MuteButton } from './components/MuteButton';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useBackgroundAudio } from './hooks/useBackgroundAudio';

export function App() {
  const { isMuted, currentTrack, toggleMute, deckARef, deckBRef } =
    useBackgroundAudio(AUDIO_PLAYLIST);

  return (
    <main
      className="relative h-dvh w-screen overflow-hidden bg-black"
      data-audio-track={currentTrack.title}
      data-audio-muted={String(isMuted)}
    >
      <HorizontalGallery posters={VIDEO_POSTERS} />
      <PWAInstallButton />
      <MuteButton isMuted={isMuted} onToggle={toggleMute} />

      <div className="sr-only" aria-hidden="true">
        <audio ref={deckARef} data-testid="bg-audio-deck-a" preload="auto" />
        <audio ref={deckBRef} data-testid="bg-audio-deck-b" preload="auto" />
      </div>
    </main>
  );
}

export default App;
