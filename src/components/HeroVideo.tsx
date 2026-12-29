"use client";
import { useEffect, useRef, useState } from "react";
import { videoType } from "@/lib/video.ts";

const at = (name: string) => `/video/${name}?v=3`;

/** Первый экран: ролик с грузовиком (tools/truck.py). До запуска виден первый кадр. Если видео не идёт или движение отключено в системе, виден последний: грузовик уже загружен. */
export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"wait" | "play" | "still">("wait");

  useEffect(() => {
    const el = video.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setState("still");
    el.muted = true; // без этого телефоны не дают запустить видео само
    el.src = at(`${matchMedia("(min-width: 1024px)").matches ? "truck" : "truck-m"}.${videoType(el)}.mp4`);
    el.play().catch((e: Error) => { if (e.name !== "AbortError") setState("still"); });
    return () => { el.pause(); el.removeAttribute("src"); el.load(); };
  }, []);

  const frame = state === "still" ? "end" : "start";
  return (
    <div aria-hidden="true" className="hero-film">
      <picture>
        <source media="(min-width: 1024px)" srcSet={at(`truck-${frame}.webp`)} />
        <img src={at(`truck-m-${frame}.webp`)} width={1080} height={720} alt="" fetchPriority="high" />
      </picture>
      <video
        ref={video} muted playsInline preload="none" tabIndex={-1} className={state === "play" ? "" : "opacity-0"}
        onPlaying={() => { setState("play"); video.current!.closest("section")!.dataset.play = ""; }}
        onError={() => { if (video.current?.getAttribute("src")) setState("still"); }}
      />
    </div>
  );
}
