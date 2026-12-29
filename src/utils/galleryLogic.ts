export interface AudioEngineState {
  readonly trackIndex: number;
  readonly isPlaying: boolean;
  readonly userMuted: boolean;
  readonly autoplayBlocked: boolean;
}

export const GAPLESS_HANDOFF_LEAD_SEC = 0.09;

export function getNextTrackIndex(currentIndex: number, trackCount: number): number {
  if (trackCount <= 0) return 0;
  const normalized = ((currentIndex % trackCount) + trackCount) % trackCount;
  return (normalized + 1) % trackCount;
}

export function shouldTriggerGaplessHandoff(
  currentTime: number,
  duration: number,
  leadSeconds: number = GAPLESS_HANDOFF_LEAD_SEC
): boolean {
  if (!Number.isFinite(duration) || duration <= 0) return false;
  if (!Number.isFinite(currentTime) || currentTime < 0) return false;
  const remaining = duration - currentTime;
  return remaining <= leadSeconds;
}

export function isEffectivelyMuted(state: Pick<AudioEngineState, 'userMuted' | 'autoplayBlocked'>): boolean {
  return state.userMuted || state.autoplayBlocked;
}

/**
 * Pure transition for clicking the standalone mute button.
 * Crucially, toggling mute NEVER stops, pauses, or resets trackIndex.
 */
export function toggleMuteState(state: AudioEngineState): AudioEngineState {
  if (state.autoplayBlocked) {
    return {
      ...state,
      autoplayBlocked: false,
      userMuted: false,
      isPlaying: true,
    };
  }

  return {
    ...state,
    userMuted: !state.userMuted,
    isPlaying: true,
  };
}

/**
 * Pure transition when a passive user gesture unlocks autoplay.
 * If the user explicitly muted before unlocking, keep userMuted respected.
 */
export function unlockAutoplayState(state: AudioEngineState): AudioEngineState {
  if (!state.autoplayBlocked) return state;
  return {
    ...state,
    autoplayBlocked: false,
    isPlaying: true,
  };
}

/**
 * Normalizes mouse wheel deltas into horizontal pixel travel.
 * Returns null when native horizontal trackpad scroll should handle the event directly.
 */
export function computeHorizontalWheelDelta(
  deltaX: number,
  deltaY: number,
  deltaMode: number,
  viewportWidth: number
): number | null {
  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    return null;
  }
  if (deltaY === 0) {
    return null;
  }

  let pixels = deltaY;
  if (deltaMode === 1) {
    // DOM_DELTA_LINE
    pixels = deltaY * 32;
  } else if (deltaMode === 2) {
    // DOM_DELTA_PAGE
    pixels = deltaY * Math.max(viewportWidth * 0.85, 320);
  }

  return pixels;
}

export function clampScrollTarget(target: number, maxScrollLeft: number): number {
  if (!Number.isFinite(target) || maxScrollLeft <= 0) return 0;
  return Math.max(0, Math.min(target, maxScrollLeft));
}
