import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_PLAYLIST, VIDEO_POSTERS } from '../data/media';
import {
  clampScrollTarget,
  computeHorizontalWheelDelta,
  getNextTrackIndex,
  isEffectivelyMuted,
  shouldTriggerGaplessHandoff,
  toggleMuteState,
  unlockAutoplayState,
} from './galleryLogic';

test('media manifest defines all 12 compressed videos in exact order', () => {
  assert.equal(VIDEO_POSTERS.length, 12);
  assert.equal(VIDEO_POSTERS[0].src, '/videos/01_earthrise.mp4');
  assert.equal(VIDEO_POSTERS[11].src, '/videos/12_carina_veil.mp4');
  VIDEO_POSTERS.forEach((poster, idx) => {
    assert.equal(poster.index, idx + 1);
    assert.ok(poster.src.startsWith('/videos/'));
    assert.ok(poster.src.endsWith('.mp4'));
  });
});

test('audio playlist matches exact requested 6-track order', () => {
  assert.deepEqual(
    AUDIO_PLAYLIST.map((t) => t.title),
    [
      'Rose, Part I',
      'Eternal Bliss',
      'Fontaine',
      'Rose, Part II',
      'Letter for Someone',
      'Longings',
    ]
  );
  AUDIO_PLAYLIST.forEach((track) => {
    assert.ok(track.src.startsWith('/audio/'));
    assert.ok(track.src.endsWith('.m4a'));
  });
});

test('getNextTrackIndex loops seamlessly from track 6 back to track 1', () => {
  const count = AUDIO_PLAYLIST.length;
  assert.equal(getNextTrackIndex(0, count), 1);
  assert.equal(getNextTrackIndex(4, count), 5);
  assert.equal(getNextTrackIndex(5, count), 0);
});

test('shouldTriggerGaplessHandoff fires only within lead window of valid duration', () => {
  assert.equal(shouldTriggerGaplessHandoff(100, 168.72, 0.09), false);
  assert.equal(shouldTriggerGaplessHandoff(168.6, 168.72, 0.09), false);
  assert.equal(shouldTriggerGaplessHandoff(168.64, 168.72, 0.09), true);
  assert.equal(shouldTriggerGaplessHandoff(168.72, 168.72, 0.09), true);
  assert.equal(shouldTriggerGaplessHandoff(0, Number.NaN, 0.09), false);
  assert.equal(shouldTriggerGaplessHandoff(0, 0, 0.09), false);
});

test('toggleMuteState only mutes or unmutes without stopping playback or resetting track', () => {
  const playing = {
    trackIndex: 3,
    isPlaying: true,
    userMuted: false,
    autoplayBlocked: false,
  };

  const muted = toggleMuteState(playing);
  assert.equal(muted.userMuted, true);
  assert.equal(muted.isPlaying, true);
  assert.equal(muted.trackIndex, 3);
  assert.equal(isEffectivelyMuted(muted), true);

  const unmuted = toggleMuteState(muted);
  assert.equal(unmuted.userMuted, false);
  assert.equal(unmuted.isPlaying, true);
  assert.equal(unmuted.trackIndex, 3);
  assert.equal(isEffectivelyMuted(unmuted), false);
});

test('toggleMuteState unlocks audio when initial autoplay was blocked', () => {
  const blocked = {
    trackIndex: 0,
    isPlaying: true,
    userMuted: false,
    autoplayBlocked: true,
  };
  assert.equal(isEffectivelyMuted(blocked), true);

  const unlocked = toggleMuteState(blocked);
  assert.equal(unlocked.autoplayBlocked, false);
  assert.equal(unlocked.userMuted, false);
  assert.equal(unlocked.isPlaying, true);
  assert.equal(isEffectivelyMuted(unlocked), false);
});

test('unlockAutoplayState preserves explicit user mute choice', () => {
  const blockedButMuted = {
    trackIndex: 2,
    isPlaying: true,
    userMuted: true,
    autoplayBlocked: true,
  };
  const unlocked = unlockAutoplayState(blockedButMuted);
  assert.equal(unlocked.autoplayBlocked, false);
  assert.equal(unlocked.userMuted, true);
  assert.equal(isEffectivelyMuted(unlocked), true);
});

test('computeHorizontalWheelDelta converts vertical wheel and yields to horizontal trackpad', () => {
  assert.equal(computeHorizontalWheelDelta(0, 120, 0, 1440), 120);
  assert.equal(computeHorizontalWheelDelta(0, 3, 1, 1440), 96);
  assert.equal(computeHorizontalWheelDelta(40, 10, 0, 1440), null);
  assert.equal(computeHorizontalWheelDelta(0, 0, 0, 1440), null);
});

test('clampScrollTarget bounds scroll position safely', () => {
  assert.equal(clampScrollTarget(-50, 3960), 0);
  assert.equal(clampScrollTarget(5000, 3960), 3960);
  assert.equal(clampScrollTarget(1200, 3960), 1200);
});
