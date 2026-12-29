"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Dictionary } from "@content/ru.ts";
import { blur } from "@content/story-blur.ts";
import { story } from "@content/story.ts";

type Props = { t: Dictionary["home"]["story"]; request: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** История при прокрутке: камера приближается, сцены перетекают одна в другую. Без JavaScript и при отключённой анимации это обычные картинки с подписями. */
export function Story({ t, request }: Props) {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = section.current!, fill = bar.current!, box = stage.current!, scenes = [...root.querySelectorAll<HTMLElement>(".story-scene")], texts = scenes.map((s) => s.querySelector<HTMLElement>(".story-text")!), shots = scenes.map((s) => s.querySelector("picture")!), images = scenes.map((s) => s.querySelector("img")!);
    if (getComputedStyle(box).position !== "sticky") return;
    let top = 0, run = 1; // место блока на странице: меряем при смене размера, а не в каждом кадре
    const measure = () => { const r = root.getBoundingClientRect(); top = r.top + scrollY - parseFloat(getComputedStyle(box).top); run = r.height - box.offsetHeight; };
    const was: string[] = [], stop = new AbortController();
    let cur = 0, frame = 0, last = 0, dead = false;

    const goal = () => (run > 0 ? clamp((scrollY - top) / run) : 0); // при уходе со страницы высота становится нулевой
    /** Доля прокрутки → номер сцены с дробной частью */
    const sceneAt = (p: number) => { let i = 6; while (i && p * 100 < story.starts[i]) i--; const a = story.starts[i], b = story.starts[i + 1] ?? 100; return i + (p * 100 - a) / (b - a); };
    /** Меняем только прозрачность и transform: это делает видеокарта, страница не пересчитывается */
    const paint = () => {
      if (dead) return;
      const t = sceneAt(cur), fade = story.fade;
      fill.style.transform = `scaleY(${cur})`;
      const seen = shots.map((_, i) => (i ? clamp((t - i + fade) / fade) : 1));
      shots.forEach((el, i) => {
        // Сцену под непрозрачной не рисуем. Соседние держим наготове, чтобы их появление не давало рывка
        const covered = seen.slice(i + 1).includes(1), near = Math.abs(t - i - 0.5) < 1.5, zoom = 1 + story.zoom * clamp((t - i + fade) / (1 + fade));
        const key = covered || (!seen[i] && !near) ? "" : `${Math.max(seen[i], 0.001)}:${zoom.toFixed(5)}`;
        if (was[i] === key) return;
        was[i] = key;
        el.style.visibility = key ? "visible" : "hidden";
        if (key) { el.style.opacity = String(Math.max(seen[i], 0.001)); el.style.transform = `scale(${zoom.toFixed(5)})`; }
      });
      texts.forEach((el, i) => {
        const show = i ? clamp((t - i + 0.1) / 0.12) : 1, hide = i < 6 ? clamp((t - i - 0.76) / 0.1) : 0, k = show * (1 - hide);
        const y = (1 - show) * 28 - hide * 18, key = `${k}:${y}`;
        if (was[i + 7] === key) return; // подпись не изменилась
        was[i + 7] = key;
        el.style.opacity = String(k);
        el.style.visibility = k > 0 ? "visible" : "hidden";
        el.style.transform = `translateY(${y}px)`;
        el.toggleAttribute("data-in", k > 0.05);
      });
    };
    const tick = (time: number) => {
      frame = 0;
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 0.016, to = goal();
      if (to === cur) { last = 0; return; }
      cur += (to - cur) * (1 - Math.exp(-dt * story.smooth));
      if (Math.abs(to - cur) < 0.0002) cur = to;
      paint();
      last = cur === to ? 0 : time;
      if (cur !== to) wake();
    };
    const wake = () => { if (!frame && !dead) frame = requestAnimationFrame(tick); };

    /** Чёткая картинка проявляется целиком, когда скачана и раскодирована: до этого видна размытая копия */
    images.forEach((el) => {
      const show = () => { el.dataset.ready = ""; }, done = () => { el.decode().then(show, show); };
      el.addEventListener("load", done, { signal: stop.signal });
      if (el.complete && el.naturalWidth) done();
    });
    /** Скачиваем заранее по порядку, начиная со сцены на экране: так нужная приходит первой */
    const load = () => {
      if (dead) return;
      const now = Math.floor(sceneAt(goal())), wait = images.filter((el) => el.loading === "lazy" && !el.complete), el = wait.find((el) => images.indexOf(el) >= now) ?? wait[0];
      if (!el) return;
      for (const type of ["load", "error"]) el.addEventListener(type, load, { once: true, signal: stop.signal });
      el.loading = "eager";
    };

    root.dataset.live = "";
    measure();
    cur = goal();
    paint();
    addEventListener("scroll", wake, { signal: stop.signal, passive: true });
    const timer = setTimeout(load, scrollY > 100 ? 0 : 600);
    const sized = new ResizeObserver(() => { measure(); cur = goal(); paint(); });
    sized.observe(box);
    sized.observe(document.body); // блоки выше могли стать выше или ниже
    return () => { dead = true; stop.abort(); clearTimeout(timer); cancelAnimationFrame(frame); sized.disconnect(); };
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
                  <picture style={{ "--blur": `url(${blur.pc[i]})`, "--blur-m": `url(${blur.phone[i]})` } as CSSProperties}>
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
          <a href="#story-end" className="story-skip">{t.skip}</a>
          <span aria-hidden="true" className="story-bar"><span ref={bar} /></span>
        </div>
      </section>
      <div id="story-end" tabIndex={-1} className="outline-none" />
    </>
  );
}
