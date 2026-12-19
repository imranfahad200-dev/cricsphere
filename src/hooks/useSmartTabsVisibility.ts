import { useCallback, useEffect, useRef, useState } from 'react';

interface UseSmartTabsVisibilityOptions {
  /** Keep tabs fully visible while a dropdown, drawer, or modal is open */
  forceAwake?: boolean;
  /** Milliseconds before tabs gently return to translucent state after inactivity */
  idleDelayMs?: number;
  /** Optional edge zone in pixels (e.g. top 100px for desktop header tabs) */
  topEdgeWakePx?: number;
  /** Optional edge zone in pixels from bottom of viewport */
  bottomEdgeWakePx?: number;
}

/**
 * Smart visibility controller for navigation tabs.
 * Keeps tabs softly translucent when idle so underlying content stays unobstructed,
 * and smoothly wakes them to full crisp visibility when hovered, tapped, focused,
 * or when the user scrolls upward / moves into the edge trigger zone.
 */
export function useSmartTabsVisibility(options: UseSmartTabsVisibilityOptions = {}) {
  const {
    forceAwake = false,
    idleDelayMs = 3200,
    topEdgeWakePx = 0,
    bottomEdgeWakePx = 0,
  } = options;

  const [isAwake, setIsAwake] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const lastScrollYRef = useRef<number>(0);

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const wake = useCallback(() => {
    setIsAwake(true);
    clearIdleTimer();
    idleTimerRef.current = window.setTimeout(() => {
      setIsAwake(false);
    }, idleDelayMs);
  }, [clearIdleTimer, idleDelayMs]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollYRef.current = window.scrollY || 0;

    const handleScroll = () => {
      const currentY = window.scrollY || 0;
      const delta = currentY - lastScrollYRef.current;
      lastScrollYRef.current = currentY;

      // Scrolling up means the user likely wants navigation -> wake tabs
      if (delta < -8) {
        wake();
      } else if (delta > 12 && !isHovered && !isFocused && !forceAwake) {
        // Scrolling down to read content -> soften promptly
        clearIdleTimer();
        setIsAwake(false);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (topEdgeWakePx > 0 && e.clientY <= topEdgeWakePx) {
        wake();
      } else if (
        bottomEdgeWakePx > 0 &&
        window.innerHeight - e.clientY <= bottomEdgeWakePx
      ) {
        wake();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    if (topEdgeWakePx > 0 || bottomEdgeWakePx > 0) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    }

    return () => {
      clearIdleTimer();
      window.removeEventListener('scroll', handleScroll);
      if (topEdgeWakePx > 0 || bottomEdgeWakePx > 0) {
        window.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, [wake, clearIdleTimer, isHovered, isFocused, forceAwake, topEdgeWakePx, bottomEdgeWakePx]);

  const activeVisible = forceAwake || isHovered || isFocused || isAwake;

  const interactionProps = {
    onMouseEnter: () => {
      setIsHovered(true);
      clearIdleTimer();
    },
    onMouseLeave: () => {
      setIsHovered(false);
      wake();
    },
    onPointerDown: () => {
      wake();
    },
    onFocusCapture: () => {
      setIsFocused(true);
      clearIdleTimer();
    },
    onBlurCapture: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        setIsFocused(false);
        wake();
      }
    },
  };

  return { isVisible: activeVisible, wake, interactionProps };
}
