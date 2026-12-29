import { useEffect, useRef } from 'react';
import type { VideoPoster } from '../data/media';

interface VideoPosterTileProps {
  readonly poster: VideoPoster;
  readonly scrollRoot: HTMLDivElement | null;
  readonly isPriority: boolean;
}

export function VideoPosterTile({ poster, scrollRoot, isPriority }: VideoPosterTileProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isNearViewportRef = useRef<boolean>(isPriority);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const enforceSilence = () => {
      if (!video.muted) video.muted = true;
      if (video.volume !== 0) video.volume = 0;
    };

    video.defaultMuted = true;
    enforceSilence();

    const tryPlayIfActive = () => {
      if (!isNearViewportRef.current) return;
      enforceSilence();
      if (video.paused) {
        void video.play().catch(() => {});
      }
    };

    video.addEventListener('volumechange', enforceSilence);
    video.addEventListener('loadeddata', tryPlayIfActive);
    video.addEventListener('canplay', tryPlayIfActive);

    if (isPriority) {
      tryPlayIfActive();
    }

    return () => {
      video.removeEventListener('volumechange', enforceSilence);
      video.removeEventListener('loadeddata', tryPlayIfActive);
      video.removeEventListener('canplay', tryPlayIfActive);
    };
  }, [isPriority]);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isNearViewportRef.current = entry.isIntersecting;

        if (entry.isIntersecting) {
          video.muted = true;
          video.volume = 0;
          if (video.preload !== 'auto') {
            video.preload = 'auto';
          }
          if (video.paused) {
            void video.play().catch(() => {});
          }
        } else if (!video.paused) {
          video.pause();
        }
      },
      {
        root: scrollRoot,
        rootMargin: '0px 900px 0px 900px',
        threshold: 0,
      }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [scrollRoot]);

  return (
    <figure
      ref={containerRef}
      data-testid={`poster-tile-${poster.index}`}
      data-poster-id={poster.id}
      className="relative m-0 shrink-0 h-[min(100dvh,200vw)] w-[min(50dvh,100vw)] aspect-[1/2] bg-black overflow-hidden select-none"
    >
      <video
        ref={videoRef}
        src={poster.src}
        autoPlay={isPriority}
        loop
        muted
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        controls={false}
        preload={isPriority ? 'auto' : 'metadata'}
        aria-label={`${poster.title}, ${poster.numeral}`}
        className="block h-full w-full object-contain pointer-events-none select-none"
      />
    </figure>
  );
}
