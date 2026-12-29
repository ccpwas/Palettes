import { useCallback, useEffect, useRef, useState } from 'react';
import type { VideoPoster } from '../data/media';
import { clampScrollTarget, computeHorizontalWheelDelta } from '../utils/galleryLogic';
import { VideoPosterTile } from './VideoPosterTile';

interface HorizontalGalleryProps {
  readonly posters: readonly VideoPoster[];
}

export function HorizontalGallery({ posters }: HorizontalGalleryProps) {
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const currentScrollFloatRef = useRef<number>(0);
  const targetScrollRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const isAnimatingRef = useRef<boolean>(false);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
  });

  const [isDragging, setIsDragging] = useState(false);

  const setContainerNode = useCallback((node: HTMLDivElement | null) => {
    scrollerRef.current = node;
    setScrollRoot(node);
  }, []);

  const stopAnimation = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    isAnimatingRef.current = false;
  }, []);

  const animateTowardTarget = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) {
      stopAnimation();
      return;
    }

    const diff = targetScrollRef.current - currentScrollFloatRef.current;
    if (Math.abs(diff) <= 0.75) {
      currentScrollFloatRef.current = targetScrollRef.current;
      el.scrollLeft = Math.round(targetScrollRef.current);
      stopAnimation();
      return;
    }

    currentScrollFloatRef.current += diff * 0.18;
    el.scrollLeft = Math.round(currentScrollFloatRef.current);
    rafIdRef.current = window.requestAnimationFrame(animateTowardTarget);
  }, [stopAnimation]);

  const scrollToAbsolute = useCallback(
    (absoluteTarget: number) => {
      const el = scrollerRef.current;
      if (!el) return;

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const nextTarget = clampScrollTarget(absoluteTarget, maxScroll);
      if (!isAnimatingRef.current) {
        currentScrollFloatRef.current = el.scrollLeft;
      }
      targetScrollRef.current = nextTarget;

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        stopAnimation();
        currentScrollFloatRef.current = nextTarget;
        el.scrollLeft = Math.round(nextTarget);
        return;
      }

      if (!isAnimatingRef.current) {
        isAnimatingRef.current = true;
        rafIdRef.current = window.requestAnimationFrame(animateTowardTarget);
      }
    },
    [animateTowardTarget, stopAnimation]
  );

  const scrollByDelta = useCallback(
    (deltaPixels: number) => {
      const el = scrollerRef.current;
      if (!el) return;
      const base = isAnimatingRef.current ? targetScrollRef.current : el.scrollLeft;
      scrollToAbsolute(base + deltaPixels);
    },
    [scrollToAbsolute]
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      const delta = computeHorizontalWheelDelta(
        event.deltaX,
        event.deltaY,
        event.deltaMode,
        window.innerWidth
      );
      if (delta === null) {
        // Yield cleanly to native horizontal trackpad scroll.
        stopAnimation();
        return;
      }

      event.preventDefault();
      scrollByDelta(delta);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const posterStep = Math.min(window.innerHeight * 0.5, window.innerWidth);
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);

      switch (event.key) {
        case 'ArrowRight':
          event.preventDefault();
          scrollByDelta(posterStep);
          break;
        case 'ArrowLeft':
          event.preventDefault();
          scrollByDelta(-posterStep);
          break;
        case 'PageDown':
        case ' ':
          event.preventDefault();
          scrollByDelta(window.innerWidth * 0.85);
          break;
        case 'PageUp':
          event.preventDefault();
          scrollByDelta(-window.innerWidth * 0.85);
          break;
        case 'Home':
          event.preventDefault();
          scrollToAbsolute(0);
          break;
        case 'End':
          event.preventDefault();
          scrollToAbsolute(maxScroll);
          break;
        default:
          break;
      }
    };

    const handleTouchStart = () => {
      stopAnimation();
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      stopAnimation();
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [scrollByDelta, scrollToAbsolute, stopAnimation]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;

    stopAnimation();
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
    };
    el.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = scrollerRef.current;
    if (!drag.active || !el) return;

    const dx = event.clientX - drag.startX;
    el.scrollLeft = drag.startScrollLeft - dx;
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const el = scrollerRef.current;
    if (el && drag.pointerId !== null && el.hasPointerCapture(drag.pointerId)) {
      el.releasePointerCapture(drag.pointerId);
    }
    dragStateRef.current = {
      active: false,
      pointerId: null,
      startX: 0,
      startScrollLeft: 0,
    };
    setIsDragging(false);
  };

  return (
    <div
      ref={setContainerNode}
      data-testid="horizontal-gallery"
      role="region"
      aria-label="Horizontal motion poster gallery"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={`no-scrollbar flex h-dvh w-screen flex-row items-center overflow-x-auto overflow-y-hidden bg-black select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-default'
      }`}
    >
      {posters.map((poster, index) => (
        <VideoPosterTile
          key={poster.id}
          poster={poster}
          scrollRoot={scrollRoot}
          isPriority={index < 5}
        />
      ))}
    </div>
  );
}
