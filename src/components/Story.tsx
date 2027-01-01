"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Dictionary } from "@content/ru.ts";
import { blur } from "@content/story-blur.ts";
import { story } from "@content/story.ts";
import { videoType } from "@/lib/video.ts";

type Props = { t: Dictionary["home"]["story"]; request: string };

const at = (name: string) => `/video/site/${name}?v=${story.version}`;

/** История стройки: пять коротких роликов. Каждый играет один раз, когда доходит до экрана, прокрутка им не управляет.
    Наезд сцен друг на друга делает CSS (position: sticky). Без анимации в системе видны последние кадры. */
export function Story({ t, request }: Props) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const scenes = [...list.current!.children] as HTMLElement[], films = scenes.map((s) => s.querySelector("video")!), stop = new AbortController();
    const kind = matchMedia("(max-aspect-ratio: 1/1)").matches ? "m" : "";
    const load = (i: number) => { const el = films[i]; if (el && !el.src) { el.muted = true; el.preload = "auto"; el.src = at(`${i + 1}${kind}.${videoType(el)}.mp4`); } };
    let now = -1;
    const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); load(scenes.indexOf(e.target as HTMLElement)); } }), { rootMargin: "100% 0px" });
    const seen = new IntersectionObserver((es) => es.forEach((e) => {
      const i = films.indexOf(e.target as HTMLVideoElement), el = films[i];
      if (e.intersectionRatio >= 0.5 && i > now) {
        if (now >= 0) films[now].pause(); // следующая сцена закрывает прошлую
        now = i;
      } else if (e.intersectionRatio < 0.5 && i === now) { el.pause(); now = i - 1; return; }
      if (i === now && !el.ended) { load(i); el.play().catch(() => {}); } // не запустилось: остаётся картинка
    }), { threshold: [0, 0.5] });
    films.forEach((el, i) => {
      el.addEventListener("playing", () => { el.dataset.on = ""; }, { once: true, signal: stop.signal });
      near.observe(scenes[i]);
      seen.observe(el);
    });
    return () => { stop.abort(); near.disconnect(); seen.disconnect(); films.forEach((el) => { el.pause(); el.removeAttribute("src"); el.load(); }); };
  }, []);

  return (
    <section aria-labelledby="story" className="story">
      <h2 id="story" className="sr-only">{t.title}</h2>
      <ol ref={list}>
        {t.scenes.map(({ title, text }, i) => (
          <li key={title} className="story-scene">
            <div className="story-text">
              <span aria-hidden="true" className="scale mb-5 block max-w-52 text-field" style={{ "--fill-x": (i + 1) / t.scenes.length } as CSSProperties} />
              <h3>{title}</h3>
              <p>{text}</p>
              {i === t.scenes.length - 1 && <a href="#request" className="btn-accent mt-6 min-h-15 px-9 text-lg">{request}</a>}
            </div>
            <div aria-hidden="true" className="story-film" style={{ "--blur": `url(${blur.pc[i]})`, "--blur-m": `url(${blur.phone[i]})` } as CSSProperties}>
              <picture>
                <source media="(prefers-reduced-motion: reduce) and (max-aspect-ratio: 1/1)" srcSet={at(`${i + 1}m-end.webp`)} />
                <source media="(prefers-reduced-motion: reduce)" srcSet={at(`${i + 1}-end.webp`)} />
                <source media="(max-aspect-ratio: 1/1)" srcSet={at(`${i + 1}m-start.webp`)} />
                <img src={at(`${i + 1}-start.webp`)} width={1600} height={900} alt="" loading="lazy" decoding="async" />
              </picture>
              <video muted playsInline preload="none" tabIndex={-1} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
