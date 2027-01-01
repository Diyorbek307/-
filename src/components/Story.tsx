"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Dictionary } from "@content/ru.ts";
import { blur } from "@content/story-blur.ts";
import { story } from "@content/story.ts";
import { videoType } from "@/lib/video.ts";

type Props = { t: Dictionary["home"]["story"]; request: string };

const at = (name: string) => `/video/story/${name}?v=${story.version}`;
const { starts, length } = story;

/** История стройки: один непрерывный полёт камеры (tools/flight.py). Играет сам, когда блок на экране, и замирает, когда его пролистали.
    Подпись и полоса этапов идут за временем ролика. Если движение отключено в системе, виден готовый офис, ролик запускается кнопкой. */
export function Story({ t, request }: Props) {
  const film = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), bar = useRef<HTMLOListElement>(null);
  const held = useRef(false); // пользователь сам поставил на паузу
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(false);

  const load = () => {
    const el = video.current!;
    if (el.src) return;
    el.muted = true; // без этого телефоны не дают запустить видео само
    el.src = at(`flight${matchMedia("(max-aspect-ratio: 1/1)").matches ? "-m" : ""}.${videoType(el)}.mp4`);
  };
  const play = () => { load(); video.current!.play().catch(() => {}); }; // не запустилось: остаётся картинка и кнопка

  useEffect(() => {
    const el = video.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { held.current = true; setScene(starts.length - 1); return; }
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); el.preload = "auto"; load(); } }, { rootMargin: "100% 0px" });
    const seen = new IntersectionObserver(([e]) => { if (e.intersectionRatio < 0.5) el.pause(); else if (!held.current && !el.ended) play(); }, { threshold: [0, 0.5] });
    near.observe(film.current!);
    seen.observe(film.current!);
    return () => { near.disconnect(); seen.disconnect(); el.pause(); el.removeAttribute("src"); el.load(); };
  }, []);

  const tick = () => {
    const now = video.current!.currentTime;
    setScene(starts.findLastIndex((s) => now >= s - 0.05));
    [...bar.current!.children].forEach((li, i) => (li as HTMLElement).style.setProperty("--done", String(Math.min(1, Math.max(0, (now - starts[i]) / ((starts[i + 1] ?? length) - starts[i]))))));
  };
  const jump = (i: number) => { held.current = false; load(); video.current!.currentTime = starts[i]; setScene(i); play(); };
  const toggle = () => {
    const el = video.current!;
    held.current = playing;
    if (playing) el.pause();
    else { if (el.ended) el.currentTime = 0; play(); }
  };

  return (
    <section aria-labelledby="story" className="story">
      <h2 id="story" className="sr-only">{t.title}</h2>
      <div className="story-text">
        <ol className="story-captions">
          {t.scenes.map(({ title, text }, i) => <li key={title} data-on={i === scene || undefined}><h3>{title}</h3><p>{text}</p></li>)}
        </ol>
        <a href="#request" className="btn-accent mt-6 min-h-15 px-9 text-lg">{request}</a>
      </div>
      <div ref={film} className="story-film" style={{ "--blur": `url(${blur.pc})`, "--blur-m": `url(${blur.phone})` } as CSSProperties}>
        <picture>
          <source media="(prefers-reduced-motion: reduce) and (max-aspect-ratio: 1/1)" srcSet={at("flight-m-end.webp")} />
          <source media="(prefers-reduced-motion: reduce)" srcSet={at("flight-end.webp")} />
          <source media="(max-aspect-ratio: 1/1)" srcSet={at("flight-m-start.webp")} />
          <img src={at("flight-start.webp")} width={1600} height={900} alt="" loading="lazy" decoding="async" />
        </picture>
        <video
          ref={video} muted playsInline preload="none" tabIndex={-1} aria-hidden="true" data-on={shown || undefined}
          onPlaying={() => { setShown(true); setPlaying(true); }} onPause={() => setPlaying(false)} onTimeUpdate={tick} onSeeked={tick}
        />
        <div className="story-bar">
          <button type="button" onClick={toggle} aria-label={playing ? t.pause : t.play}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"} /></svg>
          </button>
          <ol ref={bar}>
            {t.scenes.map(({ title }, i) => <li key={title}><button type="button" onClick={() => jump(i)} aria-label={title} aria-current={i === scene ? "step" : undefined} /></li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}
