// `<DarkenNumber>` — black out a full Aadhaar number on a family's paper (Story 6.43, Task 5.1; AC10; DL14; `2026-12-30-738` item 3).
//
// The SERVER draws the page and blacks the pixels out; this file only says where. A box is kept in fractions of the page, so the size on screen does ⛔ matter.
// Drawn with a pointer, or added and moved with the keyboard. The box is shown black: what is seen before "for good" is what will be kept.
// `darkened_at` names the picture the boxes were drawn on: if somebody else darkened the paper meanwhile the server refuses, and the new picture is shown.

import {
  APPEAL_PAPER_CHANGED,
  APPEAL_PAPER_MAX_BOXES,
  APPEAL_PAPER_NOT_DRAWABLE,
  APPEAL_PAPER_ORIGINAL_WAITING,
  type AppealFamilyPaper,
  type AppealFamilyPaperPageResponse,
  type AppealPaperBox,
  type AppealPaperDarkenRequest,
  type AppealPaperDarkenResponse,
} from '@twt/contracts';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { appealFamilyEn } from './i18n-en.js';
import { day, familyErrorWords } from './words.js';

const t = appealFamilyEn.darken;

/** One press of an arrow key, and the smallest side, as a part of the page. */
const STEP = 0.01;
const SMALLEST = 0.01;
const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));

/** The box between two points of the page, or `null` for a click that drew nothing. */
export function boxBetween(page: number, a: { x: number; y: number }, b: { x: number; y: number }): AppealPaperBox | null {
  const [x, y] = [clamp(Math.min(a.x, b.x), 0, 1), clamp(Math.min(a.y, b.y), 0, 1)];
  const [w, h] = [clamp(Math.max(a.x, b.x), 0, 1) - x, clamp(Math.max(a.y, b.y), 0, 1) - y];
  return w < SMALLEST || h < SMALLEST ? null : { page, x, y, w, h };
}

/** An arrow key moves the box, with Shift it changes the size; the box never leaves the page. `null` — another key. */
export function boxAfterKey(box: AppealPaperBox, key: string, shift: boolean): AppealPaperBox | null {
  const [dx, dy] = key === 'ArrowLeft' ? [-STEP, 0] : key === 'ArrowRight' ? [STEP, 0] : key === 'ArrowUp' ? [0, -STEP] : key === 'ArrowDown' ? [0, STEP] : [null, null];
  if (dx === null || dy === null) return null;
  return shift
    ? { ...box, w: clamp(box.w + dx, SMALLEST, 1 - box.x), h: clamp(box.h + dy, SMALLEST, 1 - box.y) }
    : { ...box, x: clamp(box.x + dx, 0, 1 - box.w), y: clamp(box.y + dy, 0, 1 - box.h) };
}

export interface DarkenNumberProps {
  readonly paper: AppealFamilyPaper;
  readonly load: (page: number) => Promise<AppealFamilyPaperPageResponse>;
  readonly send: (body: AppealPaperDarkenRequest) => Promise<AppealPaperDarkenResponse>;
  readonly onDarkened: (paper: AppealFamilyPaper) => void;
  /** The paper is no longer what the list says: its link is dead. ⛔ The list is read again only by a press (DL12, Task 5.4). */
  readonly onStale: () => void;
}

export function DarkenNumber({ paper, load, send, onDarkened, onStale }: DarkenNumberProps): ReactElement {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [drawn, setDrawn] = useState<AppealFamilyPaperPageResponse | null>(null);
  const [boxes, setBoxes] = useState<readonly AppealPaperBox[]>([]);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState<'load' | 'send' | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The server's own word, when it is newer than the list this paper came from.
  const [waitsToo, setWaitsToo] = useState(false);
  const running = useRef(false);
  // Goes up each time the panel closes: an answer asked for before that sets nothing.
  const generation = useRef(0);
  const againRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const askRef = useRef<HTMLParagraphElement>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const [drawing, setDrawing] = useState<AppealPaperBox | null>(null);
  // Which box to give focus to once it is on screen: one just added with the keyboard.
  const focusBox = useRef<number | null>(null);
  const boxRefs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    if (focusBox.current !== null) boxRefs.current[focusBox.current]?.focus();
    focusBox.current = null;
  }, [boxes]);
  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (asking) askRef.current?.focus();
  }, [asking]);
  const waiting = paper.original_waiting || waitsToo;

  async function run(what: 'load' | 'send', act: (current: () => boolean) => Promise<void>, unsure: string): Promise<void> {
    if (running.current) return;
    running.current = true;
    setBusy(what);
    setError(null);
    const mine = generation.current;
    const current = (): boolean => generation.current === mine;
    try {
      await act(current);
    } catch (err) {
      if (!current()) return;
      let words = familyErrorWords(err, { [APPEAL_PAPER_CHANGED]: t.changed, [APPEAL_PAPER_NOT_DRAWABLE]: t.notDrawable, 'appeal.paper_busy': t.busy, 'appeal.paper_unavailable': appealFamilyEn.gone }, unsure);
      if (err instanceof ApiError && err.code === APPEAL_PAPER_CHANGED) {
        // The boxes belong to a picture that is gone.
        setBoxes([]);
        setAsking(false);
        onStale();
        const next = await load(1).catch(() => null);
        if (!current()) return;
        setDrawn(next);
        if (next === null) words = t.failed; // ⛔ "this is the new picture" beside none
      }
      if (err instanceof ApiError && err.code === APPEAL_PAPER_ORIGINAL_WAITING) {
        close();
        onStale(); // somebody else darkened it: any link in hand opens the copy with the number
        setWaitsToo(true);
        setTimeout(() => againRef.current?.focus(), 0);
        return;
      }
      setError(words);
    } finally {
      // After a close the panel is already free, and a new load may be running.
      if (current()) {
        running.current = false;
        setBusy(null);
      }
    }
  }
  const show = (page: number): Promise<void> =>
    run(
      'load',
      async (current) => {
        const next = await load(page);
        if (!current()) return;
        // Somebody else darkened it meanwhile: any link in hand is to the old file, and boxes drawn on the old picture ⛔ go onto this one.
        // (The first page is compared with what the list said, so a link opened before it goes too.)
        if (next.darkened_at !== (drawn !== null ? drawn.darkened_at : (paper.darkened?.at ?? null))) {
          onStale();
          if (boxes.length > 0) {
            setBoxes([]);
            setAsking(false);
            setError(t.changed);
          }
        }
        setDrawn(next);
      },
      t.failed,
    );
  const close = (): void => {
    generation.current += 1;
    running.current = false;
    setBusy(null);
    setOpen(false);
    setDrawn(null);
    setBoxes([]);
    setAsking(false);
  };
  const sendBoxes = (body: AppealPaperDarkenRequest): Promise<void> =>
    run(
      'send',
      async () => {
        const { paper: now } = await send(body);
        close();
        setWaitsToo(false);
        onDarkened(now);
        // What was pressed is gone: focus goes to what the act did.
        setTimeout(() => doneRef.current?.focus(), 0);
      },
      appealFamilyEn.unsure,
    );

  const at = (e: PointerEvent): { x: number; y: number } => {
    const r = areaRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const full = boxes.length >= APPEAL_PAPER_MAX_BOXES;
  const free = busy === null && !asking;
  const add = (b: AppealPaperBox | null): void => {
    if (b === null || full) return;
    setError(null);
    setBoxes((was) => [...was, b]);
  };
  const onKey = (i: number) => (e: KeyboardEvent): void => {
    const next = free ? boxAfterKey(boxes[i]!, e.key, e.shiftKey) : null;
    if (next === null) return;
    e.preventDefault(); // ⛔ scroll the page away under the box
    setBoxes(boxes.map((b, j) => (j === i ? next : b)));
  };

  return (
    <div className="flex flex-col gap-2">
      {paper.darkened !== null ? (
        <p ref={doneRef} tabIndex={-1} className="text-xs" data-testid={`family-paper-darkened-${paper.paper_id}`}>
          {t.done(paper.darkened.by_display, day(paper.darkened.at))}
        </p>
      ) : null}
      {waiting ? (
        <div className="flex flex-col gap-1" data-testid={`family-paper-waiting-${paper.paper_id}`}>
          <p role="alert">{t.waiting}</p>
          <button ref={againRef} type="button" className="self-start rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={busy !== null} onClick={() => void sendBoxes({ boxes: [], darkened_at: paper.darkened?.at ?? null })} data-testid={`family-paper-again-${paper.paper_id}`}>
            {busy === 'send' ? t.sending : t.again}
          </button>
        </div>
      ) : !open ? (
        <button
          ref={startRef}
          type="button"
          className="self-start text-xs underline"
          onClick={() => {
            setOpen(true);
            void show(1);
          }}
          data-testid={`family-paper-darken-${paper.paper_id}`}
        >
          {t.start}
        </button>
      ) : (
        <div ref={panelRef} tabIndex={-1} role="group" aria-labelledby={`${id}-draw`} className="flex flex-col gap-2 rounded border p-2" data-testid={`family-paper-draw-${paper.paper_id}`}>
          <p id={`${id}-draw`} className="font-medium">
            {t.draw}
          </p>
          <p id={`${id}-keys`} className="text-xs opacity-70">
            {t.keys}
          </p>
          <p role="status" className="text-xs empty:sr-only">
            {busy === 'load' ? t.loading : drawn !== null && drawn.pages > 1 ? t.page(drawn.page, drawn.pages) : ''}
          </p>
          {drawn !== null ? (
            <>
              <div
                ref={areaRef}
                className="relative w-full max-w-3xl touch-none select-none border"
                data-testid={`family-paper-page-${paper.paper_id}`}
                onPointerDown={(e) => {
                  if (!free || e.button > 0) return;
                  from.current = at(e);
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (from.current !== null) setDrawing(boxBetween(drawn.page, from.current, at(e)));
                }}
                onPointerUp={(e) => {
                  if (from.current !== null) add(boxBetween(drawn.page, from.current, at(e)));
                  from.current = null;
                  setDrawing(null);
                }}
                onPointerCancel={() => {
                  from.current = null;
                  setDrawing(null);
                }}
              >
                <img src={drawn.picture} alt={t.picture(drawn.page)} width={drawn.width} height={drawn.height} draggable={false} className="block h-auto w-full" />
                {boxes.map((b, i) =>
                  b.page === drawn.page ? (
                    <div
                      key={i}
                      ref={(el) => {
                        boxRefs.current[i] = el;
                      }}
                      role="group"
                      tabIndex={0}
                      aria-label={t.box(i + 1)}
                      aria-describedby={`${id}-keys`}
                      className="absolute bg-black outline-offset-2 focus:outline focus:outline-2 focus:outline-blue-600"
                      style={place(b)}
                      onKeyDown={onKey(i)}
                      data-testid={`family-paper-box-${i + 1}`}
                    />
                  ) : null,
                )}
                {drawing !== null ? <div aria-hidden className="absolute bg-black/70" style={place(drawing)} /> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={!free || full} onClick={() => {
                  if (!free || full) return;
                  focusBox.current = boxes.length;
                  add({ page: drawn.page, x: 0.35, y: 0.45, w: 0.3, h: 0.05 });
                }} data-testid="family-paper-add-box">
                  {t.addBox}
                </button>
                {boxes.map((b, i) =>
                  b.page === drawn.page ? (
                    <button key={i} type="button" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={!free} onClick={() => {
                      if (!free) return;
                      setBoxes(boxes.filter((_, j) => j !== i));
                      panelRef.current?.focus();
                    }} data-testid={`family-paper-remove-${i + 1}`}>
                      {t.remove(i + 1)}
                    </button>
                  ) : null,
                )}
                {drawn.pages > 1 ? (
                  <>
                    <button type="button" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={busy !== null || drawn.page === 1} onClick={() => { if (busy === null && drawn.page > 1) void show(drawn.page - 1); }} data-testid="family-paper-before">
                      {t.before}
                    </button>
                    <button type="button" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={busy !== null || drawn.page === drawn.pages} onClick={() => { if (busy === null && drawn.page < drawn.pages) void show(drawn.page + 1); }} data-testid="family-paper-next">
                      {t.next}
                    </button>
                  </>
                ) : null}
              </div>
              {asking ? (
                <div className="flex flex-col gap-2">
                  <p ref={askRef} tabIndex={-1} className="font-medium" aria-describedby={drawn.pages > 1 ? `${id}-where` : undefined} data-testid="family-paper-confirm">
                    {t.confirm}
                  </p>
                  {/* Every box and its page: one forgotten on another page would be blacked out for good, unseen. */}
                  {drawn.pages > 1 ? (
                    <ul id={`${id}-where`} className="text-xs" data-testid="family-paper-where">
                      {boxes.map((b, i) => (
                        <li key={i}>
                          {t.box(i + 1)}: {t.page(b.page, drawn.pages)}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="rounded bg-black px-3 py-1 text-white aria-disabled:opacity-50" aria-disabled={busy !== null} onClick={() => void sendBoxes({ boxes: [...boxes], darkened_at: drawn.darkened_at })} data-testid="family-paper-yes">
                      {busy === 'send' ? t.sending : t.yes}
                    </button>
                    <button type="button" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={busy !== null} onClick={() => {
                      if (busy !== null) return;
                      setAsking(false);
                      panelRef.current?.focus();
                    }} data-testid="family-paper-back">
                      {t.back}
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="self-start rounded bg-black px-3 py-1 text-white aria-disabled:opacity-50" aria-disabled={busy !== null} onClick={() => {
                  if (busy !== null) return;
                  if (boxes.length === 0) setError(t.noBox);
                  else {
                    setError(null);
                    setAsking(true);
                  }
                }} data-testid="family-paper-look">
                  {t.look}
                </button>
              )}
            </>
          ) : busy === null ? (
            <button type="button" className="self-start rounded border px-3 py-1" onClick={() => void show(1)} data-testid="family-paper-reload">
              {t.reload}
            </button>
          ) : null}
          <button type="button" className="self-start text-xs underline aria-disabled:opacity-50" aria-disabled={busy === 'send'} onClick={() => {
            if (busy === 'send') return;
            close();
            setError(null);
            setTimeout(() => startRef.current?.focus(), 0);
          }} data-testid="family-paper-stop">
            {t.stop}
          </button>
        </div>
      )}
      {error !== null ? (
        <p role="alert" className="text-status-fail-fg" data-testid={`family-paper-darken-error-${paper.paper_id}`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

const place = (b: AppealPaperBox): { left: string; top: string; width: string; height: string } => ({ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` });
