"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Dictionary } from "@content/ru.ts";
import { story } from "@content/story.ts";
import { createFlight } from "@/lib/flight.ts";

type Props = { t: Dictionary["home"]["story"]; request: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** История при прокрутке: полёт камеры из готовых кадров. Без JavaScript, при отключённой анимации и экономии трафика это обычные картинки с подписями. */
export function Story({ t, request }: Props) {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = section.current!, fill = bar.current!, view = canvas.current!, box = stage.current!, scenes = [...root.querySelectorAll<HTMLElement>(".story-scene")], texts = scenes.map((s) => s.querySelector<HTMLElement>(".story-text")!);
    if (getComputedStyle(box).position !== "sticky") return;
    let film: ReturnType<typeof createFlight> | undefined;
    let cur = -1, frame = 0, last = 0, dead = false;
    const stop = new AbortController(), tall = matchMedia("(max-aspect-ratio: 1/1)");

    const goal = () => { const r = root.getBoundingClientRect(), top = parseFloat(getComputedStyle(box).top); return clamp((top - r.top) / (r.height - box.offsetHeight)); };
    /** Доля прокрутки → номер сцены с дробной частью */
    const sceneAt = (p: number) => { let i = 6; while (i && p * 100 < story.starts[i]) i--; const a = story.starts[i], b = story.starts[i + 1] ?? 100; return i + (p * 100 - a) / (b - a); };
    const paint = () => {
      if (dead) return;
      const t = sceneAt(cur), now = Math.min(6, Math.floor(t));
      film?.show(cur);
      fill.style.transform = `scaleY(${cur})`;
      texts.forEach((el, i) => {
        const show = i ? clamp((t - i - 0.06) / 0.12) : 1, hide = i < 6 ? clamp((t - i - 0.84) / 0.1) : 0, k = show * (1 - hide);
        el.style.opacity = String(k);
        el.style.visibility = k > 0 ? "visible" : "hidden";
        el.style.transform = `translateY(${(1 - show) * 28 - hide * 18}px)`;
        el.toggleAttribute("data-in", k > 0.05);
        scenes[i].toggleAttribute("data-on", i === now);
      });
    };
    const tick = (time: number) => {
      frame = 0;
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 0.016, to = goal();
      cur += (to - cur) * (1 - Math.exp(-dt * story.smooth));
      if (Math.abs(to - cur) < 0.0002) cur = to;
      paint();
      last = cur === to ? 0 : time;
      if (cur !== to) wake();
    };
    const wake = () => { if (!frame && !dead) frame = requestAnimationFrame(tick); };

    const load = () => {
      if (film || dead || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
      film = createFlight(view, { ...(tall.matches ? story.phone : story.desktop), version: story.version }, () => { paint(); root.dataset.live = ""; });
    };
    /** Телефон повернули: другой набор кадров */
    const turn = () => { if (!film) return; film.dispose(); film = undefined; delete root.dataset.live; load(); };

    cur = goal();
    paint();
    const on = (el: EventTarget, type: string, fn: () => void) => el.addEventListener(type, fn, { signal: stop.signal, passive: true });
    on(window, "scroll", () => { load(); if (root.getBoundingClientRect().top < innerHeight || cur > 0) wake(); });
    tall.addEventListener("change", turn, { signal: stop.signal });
    const timer = setTimeout(load, 7500); // после анимации первого экрана
    const sized = new ResizeObserver(() => { film?.resize(); cur = goal(); paint(); });
    sized.observe(box);
    if (scrollY > 100) load();
    return () => { dead = true; stop.abort(); clearTimeout(timer); cancelAnimationFrame(frame); sized.disconnect(); film?.dispose(); };
  }, []);

  return (
    <>
      <section ref={section} aria-labelledby="story" className="story" style={{ "--screens": story.screens, "--screens-phone": story.screensPhone } as CSSProperties}>
        <h2 id="story" className="sr-only">{t.title}</h2>
        <div ref={stage} className="story-stage">
          <ol>
            {t.scenes.map((title, i) => {
              const file = `/3d/story/${i + 1}`;
              return (
                <li key={title} className="story-scene" data-on={i === 0 ? "" : undefined}>
                  <picture>
                    <source media="(max-aspect-ratio: 1/1)" srcSet={`${file}m.webp?v=${story.version}`} width={720} height={1440} />
                    <img src={`${file}.webp?v=${story.version}`} width={1440} height={810} alt="" loading="lazy" decoding="async" />
                  </picture>
                  <div className="story-text" data-in={i === 0 ? "" : undefined}>
                    <p aria-hidden="true" className="story-num">0{i + 1} / 07</p>
                    <h3 aria-label={title}>
                      {title.split(" ").map((w, n) => <span key={n} aria-hidden="true"><span style={{ transitionDelay: `${n * 45}ms` }}>{w}</span>{" "}</span>)}
                    </h3>
                    {i === 6 && <a href="#request" className="btn-accent mt-7 min-h-15 px-9 text-lg">{request}</a>}
                  </div>
                </li>
              );
            })}
          </ol>
          <canvas ref={canvas} aria-hidden="true" className="story-canvas" />
          <a href="#story-end" className="story-skip">{t.skip}</a>
          <span aria-hidden="true" className="story-bar"><span ref={bar} /></span>
        </div>
      </section>
      <div id="story-end" tabIndex={-1} className="outline-none" />
    </>
  );
}
