'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { rooms } from '@/lib/data';

const n = rooms.length;
// the list twice, so the row to the right of the active slide never runs out
const track = [...rooms, ...rooms];

/**
 * Rooms carousel from the design: the active slide is large, the next ones are smaller and run off the right
 * edge. Endless loop, next button, dots, swipe/drag and arrow keys.
 */
export function RoomsSlider() {
  const [pos, setPos] = React.useState(0);
  const [animate, setAnimate] = React.useState(true);
  const drag = React.useRef<{ x: number; id: number } | null>(null);
  const active = pos % n;

  // after moving onto the second copy, jump back to the first one without animating
  function onTransitionEnd(event: React.TransitionEvent) {
    if (event.target !== event.currentTarget || event.propertyName !== 'translate') return;
    if (pos >= n) {
      setAnimate(false);
      setPos(pos - n);
    }
  }

  React.useEffect(() => {
    if (animate) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  const next = () => setPos((p) => Math.min(p + 1, 2 * n - 1));
  const prev = () => {
    if (pos === 0) {
      // jump to the copy without animating, then step back
      setAnimate(false);
      setPos(n);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setAnimate(true);
          setPos(n - 1);
        }),
      );
    } else setPos(pos - 1);
  };
  const goTo = (i: number) => setPos(i);

  return (
    <div
      className="rooms-viewport relative overflow-hidden py-px pe-5 sm:pe-0"
      role="region"
      aria-roledescription="carousel"
      aria-label="Cảm hứng không gian sống"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') (e.preventDefault(), next());
        if (e.key === 'ArrowLeft') (e.preventDefault(), prev());
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        drag.current = { x: e.clientX, id: e.pointerId };
      }}
      onPointerUp={(e) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        drag.current = null;
        if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      <div
        className="flex h-(--ah) items-start gap-(--gap) select-none"
        style={{
          translate: `calc(${pos} * -1 * (var(--rw) + var(--gap))) 0`,
          transition: animate ? 'translate 0.6s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
        }}
        onTransitionEnd={onTransitionEnd}
      >
        {track.map((room, i) => {
          const isActive = i === pos;
          return (
            <div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${(i % n) + 1} of ${n}`}
              aria-hidden={!isActive || undefined}
              inert={!isActive}
              className="rooms-slide relative shrink-0 overflow-hidden"
              style={{
                width: isActive ? 'var(--aw)' : 'var(--rw)',
                height: isActive ? 'var(--ah)' : 'var(--rh)',
                transition: animate ? undefined : 'none',
              }}
            >
              <Image
                src={room.image}
                alt=""
                sizes="404px"
                placeholder="blur"
                draggable={false}
                className="size-full object-cover"
              />
              <div
                className={`absolute bottom-6 left-6 flex items-end transition-[opacity,translate] duration-500 ${
                  isActive ? 'translate-y-0 opacity-100 delay-200' : 'pointer-events-none translate-y-4 opacity-0'
                }`}
              >
                <div className="bg-white/72 px-5 pt-6 pb-4 backdrop-blur-[3px] sm:px-8 sm:pt-8 sm:pb-[1.375rem]">
                  <p className="mb-0 flex items-center gap-2 font-medium text-[#616161]">
                    {String((i % n) + 1).padStart(2, '0')}
                    <span className="h-px w-[1.6875rem] bg-[#616161]" aria-hidden="true" />
                    {room.room}
                  </p>
                  <h3 className="mt-2 mb-0 text-xl leading-[1.2] font-semibold text-highlight sm:text-[1.75rem]">
                    {room.title}
                  </h3>
                </div>
                <Link
                  href={room.href}
                  className="grid size-12 shrink-0 place-items-center bg-primary text-white transition-colors hover:bg-primary-dark"
                  aria-label={`Khám phá ${room.title}`}
                >
                  <ArrowRight className="size-6" strokeWidth={1.5} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={next}
        className="absolute top-[calc(var(--ah)/2-1.5rem)] left-[min(calc(var(--aw)+var(--gap)+var(--rw)-1.6875rem),calc(100%-3.75rem))] grid size-12 cursor-pointer place-items-center rounded-full bg-white text-primary shadow-card transition-colors hover:bg-primary hover:text-white"
        aria-label="Không gian tiếp theo"
      >
        <ChevronRight className="size-6" strokeWidth={1.75} />
      </button>

      <div
        className="mt-5 flex items-center justify-center gap-1 sm:absolute sm:top-[calc(var(--rh)+2.5rem)] sm:left-[min(calc(var(--aw)+var(--gap)),calc(100%-7.75rem))] sm:mt-0 sm:justify-start"
        role="group"
        aria-label="Chọn không gian"
      >
        {rooms.map((room, i) => (
          <button
            key={i}
            type="button"
            className="rooms-dot cursor-pointer"
            aria-label={`Xem ${room.title}`}
            aria-current={i === active}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
    </div>
  );
}
