import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioTrack } from '../data/media';
import {
  GAPLESS_HANDOFF_LEAD_SEC,
  getNextTrackIndex,
  isEffectivelyMuted,
  shouldTriggerGaplessHandoff,
  toggleMuteState,
  unlockAutoplayState,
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

export function useBackgroundAudio(playlist: readonly AudioTrack[]): BackgroundAudioResult {
  const deckARef = useRef<HTMLAudioElement | null>(null);
  const deckBRef = useRef<HTMLAudioElement | null>(null);

  const [engineState, setEngineState] = useState<AudioEngineState>({
    trackIndex: 0,
    isPlaying: true,
    userMuted: false,
    autoplayBlocked: false,
  });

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
      // If unmuted play was still blocked before interaction, keep playing muted seamlessly.
      incomingDeck.muted = true;
      void incomingDeck.play().catch(() => {});
    });

    if (standbyPreloadTimerRef.current !== null) {
      window.clearTimeout(standbyPreloadTimerRef.current);
    }

    // Allow the final ~120ms tail of outgoingDeck to finish naturally, then preload the track after next.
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
    syncDeckMuteFlags(nextState);

    // Strictly never pause, stop, or reset currentTime.
    // Only ensure the active deck is running if browser autoplay had prevented startup.
    const [deckA, deckB] = getDecks();
    const activeDeck = activeDeckSlotRef.current === 0 ? deckA : deckB;
    if (activeDeck && activeDeck.paused) {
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

    const startPlayback = async () => {
      deckA.muted = false;
      deckB.muted = false;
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
        // Browser blocked unmuted autoplay; keep muted state honest until first user activation.
        deckA.muted = true;
        deckB.muted = true;
        const blockedState: AudioEngineState = {
          ...stateRef.current,
          autoplayBlocked: true,
          isPlaying: true,
        };
        stateRef.current = blockedState;
        setEngineState(blockedState);
      }
    };

    void startPlayback();

    const handlePassiveUnlock = (event: Event) => {
      if (!stateRef.current.autoplayBlocked) return;
      const target = event.target;
      if (target instanceof Element && target.closest('[data-mute-control="true"]')) {
        return;
      }

      const currentActive = activeDeckSlotRef.current === 0 ? deckA : deckB;
      const nextState = unlockAutoplayState(stateRef.current);
      const nextMuted = isEffectivelyMuted(nextState);
      deckA.muted = nextMuted;
      deckB.muted = nextMuted;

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
            // Event did not carry user activation; remain waiting for next gesture.
            deckA.muted = true;
            deckB.muted = true;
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

    deckA.addEventListener('ended', onEndedA);
    deckB.addEventListener('ended', onEndedB);
    deckA.addEventListener('error', onErrorA);
    deckB.addEventListener('error', onErrorB);

    window.addEventListener('pointerdown', handlePassiveUnlock, { passive: true });
    window.addEventListener('pointerup', handlePassiveUnlock, { passive: true });
    window.addEventListener('touchend', handlePassiveUnlock, { passive: true });
    window.addEventListener('click', handlePassiveUnlock, { passive: true });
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
      deckA.removeEventListener('ended', onEndedA);
      deckB.removeEventListener('ended', onEndedB);
      deckA.removeEventListener('error', onErrorA);
      deckB.removeEventListener('error', onErrorB);
      window.removeEventListener('pointerdown', handlePassiveUnlock);
      window.removeEventListener('pointerup', handlePassiveUnlock);
      window.removeEventListener('touchend', handlePassiveUnlock);
      window.removeEventListener('click', handlePassiveUnlock);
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
