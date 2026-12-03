import { useRef } from "react";

/**
 * Scrollable section content wrapper that scrolls internally while overflowing on mobile or
 * compact desktop windows, then hands off seamlessly to page/Lenis scroll once a boundary is reached.
 */
export function ResponsiveScrollArea({ children, className = "", ...rest }) {
  const areaRef = useRef(null);
  const touchStateRef = useRef({ lastY: 0, boundaryAccum: 0, handedOff: false });

  const emitChainScroll = (deltaY, immediate = false) => {
    if (!deltaY || typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("portfolio-chain-scroll", { detail: { deltaY, immediate } })
    );
  };

  const handleWheel = (e) => {
    const el = areaRef.current;
    if (!el) return;
    const canScroll = el.scrollHeight > el.clientHeight + 2;
    if (!canScroll) {
      emitChainScroll(e.deltaY, false);
      return;
    }

    const atTop = el.scrollTop <= 2;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    if ((e.deltaY > 0 && atBottom) || (e.deltaY < 0 && atTop)) {
      emitChainScroll(e.deltaY, false);
    }
  };

  const handleTouchStart = (e) => {
    if (!e.touches?.length) return;
    const el = areaRef.current;
    const atTop = el ? el.scrollTop <= 2 : true;
    const atBottom = el ? el.scrollTop + el.clientHeight >= el.scrollHeight - 2 : true;
    touchStateRef.current = {
      lastY: e.touches[0].clientY,
      boundaryAccum: 0,
      handedOff: false,
      startedAtTop: atTop,
      startedAtBottom: atBottom,
    };
  };

  const handleTouchMove = (e) => {
    const el = areaRef.current;
    if (!el || !e.touches?.length) return;

    const currentY = e.touches[0].clientY;
    const dy = touchStateRef.current.lastY - currentY;
    touchStateRef.current.lastY = currentY;
    if (Math.abs(dy) < 0.5) return;

    const canScroll = el.scrollHeight > el.clientHeight + 2;
    if (!canScroll) {
      emitChainScroll(dy * 1.25, true);
      return;
    }

    const atTop = el.scrollTop <= 2;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    const pushingDown = dy > 0 && atBottom;
    const pushingUp = dy < 0 && atTop;

    if (pushingDown || pushingUp) {
      const startedHere =
        (pushingDown && touchStateRef.current.startedAtBottom) ||
        (pushingUp && touchStateRef.current.startedAtTop);
      if (!startedHere && !touchStateRef.current.handedOff) {
        touchStateRef.current.boundaryAccum += Math.abs(dy);
        if (touchStateRef.current.boundaryAccum < 12) return;
        touchStateRef.current.handedOff = true;
      }
      emitChainScroll(dy * 1.25, true);
    } else {
      touchStateRef.current.boundaryAccum = 0;
      touchStateRef.current.handedOff = false;
      touchStateRef.current.startedAtTop = false;
      touchStateRef.current.startedAtBottom = false;
    }
  };

  return (
    <div
      ref={areaRef}
      data-lenis-prevent
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      className={className}
      {...rest}
    >
      {children}
    </div>
  );
}
