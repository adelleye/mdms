import { useCallback, useEffect } from "react";
import type { KeyboardEvent, KeyboardEventHandler, RefObject } from "react";

const focusableSelector = 'button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

export function useDialogFocusTrap({
  containerRef,
  initialFocusRef,
  isOpen,
  onClose,
}: {
  containerRef: RefObject<HTMLElement>;
  initialFocusRef?: RefObject<HTMLElement>;
  isOpen: boolean;
  onClose: () => void;
}): KeyboardEventHandler<HTMLElement> {
  useEffect(() => {
    if (!isOpen) return;

    initialFocusRef?.current?.focus({ preventScroll: true });

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [initialFocusRef, isOpen, onClose]);

  return useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== "Tab" || !containerRef.current) return;

      const focusableElements = Array.from(containerRef.current.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => !element.hasAttribute("disabled") && element.offsetParent !== null,
      );

      if (!focusableElements.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    },
    [containerRef],
  );
}
