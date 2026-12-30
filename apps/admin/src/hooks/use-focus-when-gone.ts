// Where the keyboard focus goes when the part of the page that held it is taken away — Story 7.21 (paid for twice there); moved here by Story 7.22, its second page.

import { type FocusEvent, type RefObject, useEffect, useRef } from 'react';

/**
 * When a part of the page is taken away, or replaced (`shown` names it; `null` when it is not there), and the keyboard focus was in it, the
 * focus goes to `messages`, which is always on the page and says what happened. ⚠ Otherwise it falls to the page body, and somebody using a
 * screen reader is told nothing. A person who has moved on is left where they are.
 *
 * `controls` names what can be DONE in a part that stays: when that changes and the control with the focus is gone, the focus goes to `reason`,
 * the element in that part that says why, or to `messages` when nothing is said there (code review R2).
 */
export function useFocusWhenGone(
  shown: string | null,
  controls: string | null = null,
): {
  readonly messages: RefObject<HTMLDivElement | null>;
  readonly reason: RefObject<HTMLDivElement | null>;
  readonly track: { readonly tabIndex: -1; readonly onFocus: (e: FocusEvent<HTMLElement>) => void; readonly onBlur: (e: FocusEvent<HTMLElement>) => void };
} {
  const messages = useRef<HTMLDivElement>(null);
  const reason = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);
  const part = useRef<HTMLElement | null>(null);
  const was = useRef({ shown, controls });
  useEffect(() => {
    const before = was.current;
    was.current = { shown, controls };
    const now = document.activeElement;
    // ⚠ On the part ITSELF is lost too: that is where Safari puts the focus when a button in it is clicked, and a part that stays keeps it there
    // while everything in it is replaced (Story 7.22's browser pass, WebKit).
    const lost = now === null || now === document.body || now === part.current;
    if (before.shown === null || !hadFocus.current || !lost) return;
    if (before.shown !== shown) messages.current?.focus();
    else if (before.controls !== controls) (reason.current?.textContent ? reason : messages).current?.focus();
  }, [shown, controls]);
  return {
    messages,
    reason,
    track: {
      // ⚠ Safari does not give a clicked button the focus. With this it goes to the part around the button, ⛔ not to the page body, so the part
      // still counts as the place the person is (seen in the browser pass, WebKit).
      tabIndex: -1,
      onFocus: (e) => {
        hadFocus.current = true;
        part.current = e.currentTarget;
      },
      onBlur: (e) => {
        // The person has left it (another control, or a click on plain text). ⚠ Not a control that was just disabled for the save: they
        // have not moved.
        if (!(e.target as HTMLInputElement).disabled && !e.currentTarget.contains(e.relatedTarget as Node | null)) hadFocus.current = false;
      },
    },
  };
}
