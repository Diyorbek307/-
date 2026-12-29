"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Dictionary } from "@content/ru.ts";
import { story } from "@content/story.ts";
import { createFlight } from "@/lib/flight.ts";

type Props = { t: Dictionary["home"]["story"]; request: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** История при прокрутке: полёт камеры, ролик перематывается прокруткой. Без JavaScript, при отключённой анимации и экономии трафика это обычные картинки с подписями. */
export function Story({ t, request }: Props) {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), film3d = useRef<HTMLVideoElement>(null), bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = section.current!, fill = bar.current!, view = film3d.current!, box = stage.current!, scenes = [...root.querySelectorAll<HTMLElement>(".story-scene")], texts = scenes.map((s) => s.querySelector<HTMLElement>(".story-text")!);
    if (getComputedStyle(box).position !== "sticky") return;
    let film: ReturnType<typeof createFlight> | undefined;
    let top = 0, run = 1; // место блока на странице: меряем при смене размера, а не в каждом кадре
    const measure = () => { const r = root.getBoundingClientRect(); top = r.top + scrollY - parseFloat(getComputedStyle(box).top); run = r.height - box.offsetHeight; };
    let shown = -1, scene = -1;
    const was: string[] = [];
    let tired = false;
    const slow: boolean[] = [];
    /** Устройство не успевает (слабое или занято): вместо ролика остаются картинки сцен, с ними прокрутка плавная */
    const watch = (ms: number) => {
      if (!film || !("live" in root.dataset)) return;
      slow.push(ms > 50);
      if (slow.length > 40) slow.shift();
      if (slow.filter(Boolean).length < 14) return;
      tired = true;
      delete root.dataset.live;
      film.dispose();
      film = undefined;
    };
    let cur = -1, frame = 0, last = 0, dead = false;
    const stop = new AbortController(), tall = matchMedia("(max-aspect-ratio: 1/1)");

    const goal = () => (run > 0 ? clamp((scrollY - top) / run) : 0); // при уходе со страницы высота становится нулевой
    /** Доля прокрутки → номер сцены с дробной частью */
    const sceneAt = (p: number) => { let i = 6; while (i && p * 100 < story.starts[i]) i--; const a = story.starts[i], b = story.starts[i + 1] ?? 100; return i + (p * 100 - a) / (b - a); };
    const paint = () => {
      if (dead || cur === shown) return;
      shown = cur;
      const t = sceneAt(cur), now = Math.min(6, Math.floor(t));
      film?.show(cur);
      fill.style.transform = `scaleY(${cur})`;
      texts.forEach((el, i) => {
        const show = i ? clamp((t - i - 0.06) / 0.12) : 1, hide = i < 6 ? clamp((t - i - 0.84) / 0.1) : 0, k = show * (1 - hide);
        const y = (1 - show) * 28 - hide * 18, key = `${k}:${y}`;
        if (was[i] === key) return; // подпись не изменилась
        was[i] = key;
        el.style.opacity = String(k);
        el.style.visibility = k > 0 ? "visible" : "hidden";
        el.style.transform = `translateY(${y}px)`;
        el.toggleAttribute("data-in", k > 0.05);
      });
      if (now !== scene) { scene = now; scenes.forEach((s, i) => s.toggleAttribute("data-on", i === now)); }
    };
    const tick = (time: number) => {
      frame = 0;
      if (last) watch(time - last);
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 0.016, to = goal();
      cur += (to - cur) * (1 - Math.exp(-dt * story.smooth));
      if (Math.abs(to - cur) < 0.0002) cur = to;
      paint();
      last = cur === to ? 0 : time;
      if (cur !== to) wake();
    };
    const wake = () => { if (!frame && !dead) frame = requestAnimationFrame(tick); };

    const load = () => {
      if (film || dead || tired || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
      film = createFlight(view, { ...(tall.matches ? story.phone : story.desktop), version: story.version }, () => { root.dataset.live = ""; });
      film.show(cur);
    };
    /** Телефон повернули: другой набор кадров */
    const turn = () => { if (!film) return; film.dispose(); film = undefined; delete root.dataset.live; load(); };

    measure();
    cur = goal();
    paint();
    const on = (el: EventTarget, type: string, fn: () => void) => el.addEventListener(type, fn, { signal: stop.signal, passive: true });
    on(window, "scroll", () => { load(); if (goal() !== cur) wake(); });
    tall.addEventListener("change", turn, { signal: stop.signal });
    const timer = setTimeout(load, 3500); // ролик первого экрана к этому времени уже скачан
    const sized = new ResizeObserver(() => { measure(); cur = goal(); paint(); });
    sized.observe(box);
    sized.observe(document.body); // блоки выше могли стать выше или ниже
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
                    <source media="(max-aspect-ratio: 1/1)" srcSet={`${file}m.webp?v=${story.version}`} width={864} height={1728} />
                    <img src={`${file}.webp?v=${story.version}`} width={1600} height={900} alt="" loading="lazy" decoding="async" />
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
          <video ref={film3d} muted playsInline preload="none" tabIndex={-1} aria-hidden="true" className="story-film" />
          <a href="#story-end" className="story-skip">{t.skip}</a>
          <span aria-hidden="true" className="story-bar"><span ref={bar} /></span>
        </div>
      </section>
      <div id="story-end" tabIndex={-1} className="outline-none" />
    </>
  );
}
