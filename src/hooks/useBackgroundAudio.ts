import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioTrack } from '../data/media';
import {
  GAPLESS_HANDOFF_LEAD_SEC,
  getNextTrackIndex,
  isEffectivelyMuted,
  readSavedMutePreference,
  shouldTriggerGaplessHandoff,
  toggleMuteState,
  unlockAutoplayState,
  writeSavedMutePreference,
  type AudioEngineState,
} from '../utils/galleryLogic';

interface BackgroundAudioResult {
  readonly isMuted: boolean;
  readonly currentTrackIndex: number;
  readonly currentTrack: AudioTrack;
  readonly toggleMute: () => void;
  readonly deckARef: React.RefObject<HTMLAudioElement | null>;
  readonly deckBRef: React.RefObject<HTMLAudioElement | null>;
}

function getBrowserStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function useBackgroundAudio(playlist: readonly AudioTrack[]): BackgroundAudioResult {
  const deckARef = useRef<HTMLAudioElement | null>(null);
  const deckBRef = useRef<HTMLAudioElement | null>(null);

  const [engineState, setEngineState] = useState<AudioEngineState>(() => ({
    trackIndex: 0,
    isPlaying: true,
    userMuted: readSavedMutePreference(getBrowserStorage()),
    autoplayBlocked: false,
  }));

  const stateRef = useRef<AudioEngineState>(engineState);
  stateRef.current = engineState;

  const activeDeckSlotRef = useRef<0 | 1>(0);
  const handedOffForSlotTrackRef = useRef<string | null>(null);
  const standbyPreloadTimerRef = useRef<number | null>(null);

  const getDecks = useCallback(() => {
    return [deckARef.current, deckBRef.current] as const;
  }, []);

  const syncDeckMuteFlags = useCallback(
    (state: AudioEngineState) => {
      const muted = isEffectivelyMuted(state);
      const [deckA, deckB] = getDecks();
      if (deckA) {
        deckA.muted = muted;
        deckA.volume = 1;
      }
      if (deckB) {
        deckB.muted = muted;
        deckB.volume = 1;
      }
    },
    [getDecks]
  );

  const preloadDeck = useCallback(
    (deck: HTMLAudioElement | null, trackIndex: number) => {
      if (!deck || playlist.length === 0) return;
      const track = playlist[trackIndex];
      if (!track) return;
      const resolved = new URL(track.src, window.location.origin).href;
      if (deck.src !== resolved) {
        deck.src = track.src;
        deck.preload = 'auto';
        deck.load();
      }
    },
    [playlist]
  );

  const triggerGaplessHandoff = useCallback(() => {
    if (playlist.length === 0) return;
    const [deckA, deckB] = getDecks();
    if (!deckA || !deckB) return;

    const currentSlot = activeDeckSlotRef.current;
    const currentTrackIndex = stateRef.current.trackIndex;
    const handoffKey = `${currentSlot}:${currentTrackIndex}`;
    if (handedOffForSlotTrackRef.current === handoffKey) return;
    handedOffForSlotTrackRef.current = handoffKey;

    const outgoingDeck = currentSlot === 0 ? deckA : deckB;
    const incomingSlot: 0 | 1 = currentSlot === 0 ? 1 : 0;
    const incomingDeck = incomingSlot === 0 ? deckA : deckB;

    const nextTrackIndex = getNextTrackIndex(currentTrackIndex, playlist.length);
    const upcomingTrackIndex = getNextTrackIndex(nextTrackIndex, playlist.length);

    preloadDeck(incomingDeck, nextTrackIndex);

    const effectiveMuted = isEffectivelyMuted(stateRef.current);
    incomingDeck.muted = effectiveMuted;
    incomingDeck.volume = 1;
    if (incomingDeck.currentTime > 0.05) {
      incomingDeck.currentTime = 0;
    }

    activeDeckSlotRef.current = incomingSlot;
    const nextState: AudioEngineState = {
      ...stateRef.current,
      trackIndex: nextTrackIndex,
      isPlaying: true,
    };
    stateRef.current = nextState;
    setEngineState(nextState);

    void incomingDeck.play().catch(() => {
      incomingDeck.muted = true;
      void incomingDeck.play().catch(() => {});
    });

    if (standbyPreloadTimerRef.current !== null) {
      window.clearTimeout(standbyPreloadTimerRef.current);
    }

    // Allow the final tail of outgoingDeck to finish naturally, then preload the track after next.
    standbyPreloadTimerRef.current = window.setTimeout(() => {
      if (activeDeckSlotRef.current !== currentSlot) {
        outgoingDeck.pause();
        outgoingDeck.currentTime = 0;
        preloadDeck(outgoingDeck, upcomingTrackIndex);
      }
      standbyPreloadTimerRef.current = null;
    }, 180);
  }, [getDecks, playlist, preloadDeck]);

  const toggleMute = useCallback(() => {
    const nextState = toggleMuteState(stateRef.current);
    stateRef.current = nextState;
    setEngineState(nextState);
    writeSavedMutePreference(getBrowserStorage(), nextState.userMuted);
    syncDeckMuteFlags(nextState);

    // Strictly never pause, stop, or reset currentTime.
    // Only start the active deck if browser autoplay had prevented startup while paused.
    const [deckA, deckB] = getDecks();
    const activeDeck = activeDeckSlotRef.current === 0 ? deckA : deckB;
    if (activeDeck && activeDeck.paused && !nextState.userMuted) {
      void activeDeck.play().catch(() => {
        const stillBlocked: AudioEngineState = {
          ...stateRef.current,
          autoplayBlocked: true,
        };
        stateRef.current = stillBlocked;
        setEngineState(stillBlocked);
      });
    }
  }, [getDecks, syncDeckMuteFlags]);

  useEffect(() => {
    if (playlist.length === 0) return;
    const [deckA, deckB] = getDecks();
    if (!deckA || !deckB) return;

    let disposed = false;
    activeDeckSlotRef.current = 0;
    handedOffForSlotTrackRef.current = null;

    preloadDeck(deckA, 0);
    preloadDeck(deckB, getNextTrackIndex(0, playlist.length));

    deckA.volume = 1;
    deckB.volume = 1;

    const initialMuted = stateRef.current.userMuted;
    deckA.muted = initialMuted;
    deckB.muted = initialMuted;

    const attemptAutoplay = async () => {
      if (disposed) return;
      const muted = stateRef.current.userMuted;
      deckA.muted = muted;
      deckB.muted = muted;

      try {
        await deckA.play();
        if (disposed) return;
        const nextState: AudioEngineState = {
          ...stateRef.current,
          autoplayBlocked: false,
          isPlaying: true,
        };
        stateRef.current = nextState;
        setEngineState(nextState);
      } catch {
        if (disposed) return;
        const blockedState: AudioEngineState = {
          ...stateRef.current,
          autoplayBlocked: true,
          isPlaying: true,
        };
        stateRef.current = blockedState;
        setEngineState(blockedState);
      }
    };

    void attemptAutoplay();

    // Retry autoplay once media buffers if browser wasn't ready on initial call.
    const handleCanPlayA = () => {
      if (disposed || activeDeckSlotRef.current !== 0) return;
      if (!stateRef.current.userMuted && deckA.paused) {
        void attemptAutoplay();
      }
    };

    // If browser blocked unmuted autoplay on initial load, unlock automatically on the first
    // user gesture anywhere—unless the user has saved/selected muted mode.
    const handlePassiveUnlock = (event: Event) => {
      if (stateRef.current.userMuted) return;
      const currentActive = activeDeckSlotRef.current === 0 ? deckA : deckB;
      if (!stateRef.current.autoplayBlocked && !currentActive.paused) return;

      const target = event.target;
      if (target instanceof Element && target.closest('[data-mute-control="true"]')) {
        return;
      }

      const nextState = unlockAutoplayState(stateRef.current);
      deckA.muted = false;
      deckB.muted = false;

      if (currentActive.paused) {
        void currentActive
          .play()
          .then(() => {
            if (disposed) return;
            stateRef.current = nextState;
            setEngineState(nextState);
            syncDeckMuteFlags(nextState);
          })
          .catch(() => {
            // Event did not carry browser user activation; keep waiting for next gesture.
          });
      } else {
        stateRef.current = nextState;
        setEngineState(nextState);
        syncDeckMuteFlags(nextState);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        toggleMute();
        return;
      }
      handlePassiveUnlock(event);
    };

    const handleDeckEnded = (slot: 0 | 1) => () => {
      if (activeDeckSlotRef.current === slot) {
        triggerGaplessHandoff();
      }
    };

    const handleDeckError = (slot: 0 | 1) => () => {
      if (activeDeckSlotRef.current === slot) {
        triggerGaplessHandoff();
      }
    };

    const onEndedA = handleDeckEnded(0);
    const onEndedB = handleDeckEnded(1);
    const onErrorA = handleDeckError(0);
    const onErrorB = handleDeckError(1);

    deckA.addEventListener('canplay', handleCanPlayA);
    deckA.addEventListener('ended', onEndedA);
    deckB.addEventListener('ended', onEndedB);
    deckA.addEventListener('error', onErrorA);
    deckB.addEventListener('error', onErrorB);

    window.addEventListener('pointerdown', handlePassiveUnlock, { passive: true });
    window.addEventListener('pointerup', handlePassiveUnlock, { passive: true });
    window.addEventListener('touchstart', handlePassiveUnlock, { passive: true });
    window.addEventListener('touchend', handlePassiveUnlock, { passive: true });
    window.addEventListener('click', handlePassiveUnlock, { passive: true });
    window.addEventListener('wheel', handlePassiveUnlock, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    // High-resolution boundary monitor to trigger preloaded handoff with zero pause.
    const pollId = window.setInterval(() => {
      const activeDeck = activeDeckSlotRef.current === 0 ? deckA : deckB;
      if (activeDeck.paused) return;
      if (
        shouldTriggerGaplessHandoff(
          activeDeck.currentTime,
          activeDeck.duration,
          GAPLESS_HANDOFF_LEAD_SEC
        )
      ) {
        triggerGaplessHandoff();
      }
    }, 35);

    return () => {
      disposed = true;
      window.clearInterval(pollId);
      if (standbyPreloadTimerRef.current !== null) {
        window.clearTimeout(standbyPreloadTimerRef.current);
      }
      deckA.removeEventListener('canplay', handleCanPlayA);
      deckA.removeEventListener('ended', onEndedA);
      deckB.removeEventListener('ended', onEndedB);
      deckA.removeEventListener('error', onErrorA);
      deckB.removeEventListener('error', onErrorB);
      window.removeEventListener('pointerdown', handlePassiveUnlock);
      window.removeEventListener('pointerup', handlePassiveUnlock);
      window.removeEventListener('touchstart', handlePassiveUnlock);
      window.removeEventListener('touchend', handlePassiveUnlock);
      window.removeEventListener('click', handlePassiveUnlock);
      window.removeEventListener('wheel', handlePassiveUnlock);
      window.removeEventListener('keydown', handleKeyDown);
      deckA.pause();
      deckB.pause();
    };
  }, [getDecks, playlist, preloadDeck, syncDeckMuteFlags, toggleMute, triggerGaplessHandoff]);

  return {
    isMuted: isEffectivelyMuted(engineState),
    currentTrackIndex: engineState.trackIndex,
    currentTrack: playlist[engineState.trackIndex] ?? playlist[0],
    toggleMute,
    deckARef,
    deckBRef,
  };
}
