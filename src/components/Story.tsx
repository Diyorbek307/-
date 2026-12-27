"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Lang } from "@content/index.ts";
import type { Dictionary } from "@content/ru.ts";
import { story } from "@content/story.ts";

type Props = { lang: Lang; t: Dictionary["home"]["story"]; request: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** История при прокрутке. Без JavaScript и при отключённой анимации это обычные картинки с подписями (см. .story в globals.css). */
export function Story({ lang, t, request }: Props) {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), holder = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = section.current!, fill = bar.current!, place = holder.current!, box = stage.current!, scenes = [...root.querySelectorAll<HTMLElement>(".story-scene")], texts = scenes.map((s) => s.querySelector<HTMLElement>(".story-text")!);
    if (getComputedStyle(box).position !== "sticky") return;
    let film: Awaited<ReturnType<typeof import("@/three/story.ts")["createStory"]>> | undefined;
    let cur = -1, frame = 0, last = 0, dead = false, starting = false, slow = 0, count = 0, ratio = 1.75;
    const stop = new AbortController(), phone = matchMedia("(max-width: 1023px)").matches;

    const goal = () => { const r = root.getBoundingClientRect(), top = parseFloat(getComputedStyle(box).top); return clamp((top - r.top) / (r.height - box.offsetHeight)); };
    /** Доля прокрутки → номер сцены с дробной частью */
    const sceneAt = (p: number) => { let i = 6; while (i && p * 100 < story.starts[i]) i--; const a = story.starts[i], b = story.starts[i + 1] ?? 100; return i + (p * 100 - a) / (b - a); };
    const paint = (still = true) => {
      if (dead) return;
      const t = sceneAt(cur), now = Math.min(6, Math.floor(t));
      if (film) root.style.backgroundColor = film.render(t, still);
      root.dataset.tone = t < 1.94 || t > 6.02 ? "dark" : "light";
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
      paint(cur === to);
      // Слабая видеокарта: снижаем чёткость, а не плавность
      if (film && last && document.visibilityState === "visible") { slow += dt; if (++count === 40) { if (slow / count > 0.021 && ratio > 0.7) { ratio = Math.max(0.7, Math.min(ratio, devicePixelRatio) * 0.8); film.resize(ratio); } slow = count = 0; } }
      last = cur === to ? 0 : time;
      if (cur !== to) wake();
    };
    const wake = () => { if (!frame && !dead) frame = requestAnimationFrame(tick); };

    const load = async () => {
      if (starting) return;
      starting = true;
      try {
        const font = getComputedStyle(root.querySelector("h3")!).fontFamily;
        await document.fonts.load(`800 60px ${font}`, t.sheet + t.rows.join(""));
        const { createStory } = await import("@/three/story.ts");
        if (dead) return;
        ratio = phone ? 1.5 : 1.75;
        const made = await createStory(place, t, font, phone);
        if (dead) return made.dispose();
        film = made;
        paint();
        root.dataset.live = "";
      } catch { /* нет WebGL или связи: остаются картинки сцен */ }
    };

    cur = goal();
    paint();
    const on = (el: EventTarget, type: string, fn: () => void) => el.addEventListener(type, fn, { signal: stop.signal, passive: true });
    on(window, "scroll", () => { load(); if (root.getBoundingClientRect().top < innerHeight || cur > 0) wake(); });
    const timer = setTimeout(load, 7500); // после анимации первого экрана
    const sized = new ResizeObserver(() => { film?.resize(); cur = goal(); paint(); });
    sized.observe(box);
    if (scrollY > 100) load();
    return () => { dead = true; stop.abort(); clearTimeout(timer); cancelAnimationFrame(frame); sized.disconnect(); film?.dispose(); };
  }, [t]);

  return (
    <>
      <section ref={section} aria-labelledby="story" className="story" data-tone="dark" style={{ "--screens": story.screens, "--screens-phone": story.screensPhone } as CSSProperties}>
        <h2 id="story" className="sr-only">{t.title}</h2>
        <div ref={stage} className="story-stage">
          <ol>
            {t.scenes.map((title, i) => {
              const file = `/3d/story/${i + 1}${i < 2 && lang === "uz" ? "uz" : ""}`;
              return (
                <li key={title} className="story-scene" data-on={i === 0 ? "" : undefined}>
                  <picture>
                    <source media="(max-aspect-ratio: 1/1)" srcSet={`${file}m.webp`} width={750} height={1496} />
                    <img src={`${file}.webp`} width={1440} height={836} alt="" loading="lazy" decoding="async" />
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
          <div ref={holder} aria-hidden="true" className="story-canvas" />
          <div aria-hidden="true" className="story-grid" />
          <a href="#story-end" className="story-skip">{t.skip}</a>
          <span aria-hidden="true" className="story-bar"><span ref={bar} /></span>
        </div>
      </section>
      <div id="story-end" tabIndex={-1} className="outline-none" />
    </>
  );
}
