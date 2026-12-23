import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SCHEDULE, markOf, type Player, type StepKind } from '@4dxo/engine';
import { ChevronRightIcon } from './Icons';

export interface HistoryEntry {
  actor: Player;
  kind: StepKind;
  ref: string;
  /** What happened, for the "Last turn" text: 'E8', 'L1' (chose layer 1), 'L1 ↑' (moved it). */
  desc: string;
}

// More than fit: the 'after' area clips them, so the strip can never scroll past the present.
const UPCOMING = 8;
const ARROW_DELAY_MS = 2500;
const LABEL: Record<StepKind, string> = { place: '', choose: 'Pick', move: 'Move' };

function Chip({ actor, kind, at, state }: { actor: Player; kind: StepKind; at?: string; state: 'past' | 'now' | 'next' }) {
  // Line 1: who ("P1 (X)"). Line 2: the coordinate for a mark; "Pick"/"Move" for layer steps.
  const what = kind === 'place' ? (at ?? '·') : `${LABEL[kind]}${at ? ` ${at}` : ''}`;
  return (
    <li
      className={`chip ${state}${kind === 'place' ? '' : ' layer-step'}`}
      aria-current={state === 'now' ? 'step' : undefined}
      data-now={state === 'now' ? '' : undefined}
    >
      <span className="chip-who">{markOf(actor)}</span>
      <span className="chip-what">{what}</span>
    </li>
  );
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Scrollable timeline: the whole game so far, the current step, and a few upcoming steps.
 * The current step is centred; a new move re-centres it; an arrow appears when it is off-centre.
 */
export function TurnStrip({ history, stepIndex }: { history: HistoryEntry[]; stepIndex: number }) {
  const scroller = useRef<HTMLOListElement>(null);
  const [offset, setOffset] = useState(0); // current chip centre minus view centre, in px

  const nowOffset = useCallback(() => {
    const el = scroller.current;
    const now = el?.querySelector<HTMLElement>('[data-now]');
    if (!el || !now) return 0;
    return now.offsetLeft + now.offsetWidth / 2 - (el.scrollLeft + el.clientWidth / 2);
  }, []);

  const centre = useCallback((smooth: boolean) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: el.scrollLeft + nowOffset(), behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
  }, [nowOffset]);

  // First paint: snap to the present. Every new step: animate back to it.
  const first = useRef(true);
  useLayoutEffect(() => {
    centre(!first.current);
    first.current = false;
  }, [history.length, stepIndex, centre]);

  // Scroll tracking (for the arrows) and wheel -> horizontal scrolling.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => setOffset(nowOffset());
    const onWheel = (e: WheelEvent) => {
      if (e.deltaX !== 0 || e.deltaY === 0) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onScroll);
    return () => {
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onScroll);
    };
  }, [nowOffset]);

  const sched = (i: number) => SCHEDULE[i % SCHEDULE.length]!;
  const now = sched(stepIndex);
  const off = offset > 24; // the strip can't scroll into the future, so only a right arrow is ever needed

  // Delayed entry: the arrow only appears once the strip has stayed off-centre for a while,
  // so the brief auto-scroll after each move never flashes it. It hides immediately.
  const [showArrow, setShowArrow] = useState(false);
  useEffect(() => {
    if (!off) {
      setShowArrow(false);
      return;
    }
    const t = window.setTimeout(() => setShowArrow(true), ARROW_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [off]);

  return (
    <div className="strip-wrap">
      <ol className="strip" ref={scroller} aria-label="Turn order">
        <li className="spacer" aria-hidden="true" />
        {history.map((h, i) => (
          <Chip key={i} actor={h.actor} kind={h.kind} at={h.ref} state="past" />
        ))}
        <Chip actor={now.actor} kind={now.kind} state="now" />
        <li className="after" aria-label="Upcoming steps">
          <ul className="after-list">
            {Array.from({ length: UPCOMING }, (_, i) => {
              const u = sched(stepIndex + 1 + i);
              return <Chip key={i} actor={u.actor} kind={u.kind} state="next" />;
            })}
          </ul>
        </li>
      </ol>
      <button
        type="button"
        className={`strip-return${showArrow ? ' show' : ''}`}
        onClick={() => centre(true)}
        aria-label="Back to the current move"
        tabIndex={showArrow ? 0 : -1}
      >
        <ChevronRightIcon />
      </button>
    </div>
  );
}
