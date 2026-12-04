import { useEffect, useState } from 'react';

export type DeviceType = 'mobile' | 'tablet' | 'pc';

export interface ViewportState {
  width: number;
  height: number;
  deviceType: DeviceType;
  isMobile: boolean;
  isTablet: boolean;
  isPc: boolean;
  isTouch: boolean;
  orientation: 'portrait' | 'landscape';
}

function readViewportState(): ViewportState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      deviceType: 'pc',
      isMobile: false,
      isTablet: false,
      isPc: true,
      isTouch: false,
      orientation: 'landscape',
    };
  }

  const width = Math.round(window.visualViewport?.width ?? window.innerWidth);
  const height = Math.round(window.visualViewport?.height ?? window.innerHeight);
  const isTouch =
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0;

  let deviceType: DeviceType = 'pc';
  if (width < 768) {
    deviceType = 'mobile';
  } else if (width < 1024) {
    deviceType = 'tablet';
  }

  return {
    width,
    height,
    deviceType,
    isMobile: deviceType === 'mobile',
    isTablet: deviceType === 'tablet',
    isPc: deviceType === 'pc',
    isTouch,
    orientation: width >= height ? 'landscape' : 'portrait',
  };
}

function syncDocumentViewportAttributes(state: ViewportState) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.device = state.deviceType;
  root.dataset.orientation = state.orientation;
  root.style.setProperty('--app-vw', `${state.width}px`);
  root.style.setProperty('--app-vh', `${state.height}px`);
}

export function useViewport(): ViewportState {
  const [viewport, setViewport] = useState<ViewportState>(() => {
    const initial = readViewportState();
    syncDocumentViewportAttributes(initial);
    return initial;
  });

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const next = readViewportState();
        syncDocumentViewportAttributes(next);
        setViewport((prev) =>
          prev.width === next.width &&
          prev.height === next.height &&
          prev.deviceType === next.deviceType &&
          prev.isTouch === next.isTouch &&
          prev.orientation === next.orientation
            ? prev
            : next
        );
      });
    };

    update();

    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    window.visualViewport?.addEventListener('resize', update, { passive: true });

    const pointerQuery = window.matchMedia?.('(pointer: coarse)');
    pointerQuery?.addEventListener?.('change', update);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
      pointerQuery?.removeEventListener?.('change', update);
    };
  }, []);

  return viewport;
}
