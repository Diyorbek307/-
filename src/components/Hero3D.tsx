"use client";
import { useEffect, useRef, useState } from "react";
import { Render } from "./Render";

/** Живая 3D-сцена. Библиотека загружается после текста и не задерживает открытие страницы. */
export function Hero3D({ hint }: { hint: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "live" | "image">("loading");

  useEffect(() => {
    const el = holder.current!;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const start = async () => {
      try {
        const { startScene } = await import("@/three/heroScene.ts");
        if (cancelled) return;
        dispose = startScene(el, matchMedia("(prefers-reduced-motion: reduce)").matches);
        el.closest("section")!.dataset.play = "";
        setState("live");
      } catch {
        if (!cancelled) setState("image"); // нет WebGL или связи: показываем готовую картинку
      }
    };
    const timer = setTimeout(start, 150);
    return () => { cancelled = true; clearTimeout(timer); dispose?.(); };
  }, []);

  return (
    <div className="relative h-[15.5rem] sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[62%] lg:pb-24">
      <div ref={holder} aria-hidden="true" className={`scene-mask size-full cursor-grab touch-pan-y transition-opacity duration-500 active:cursor-grabbing ${state === "live" ? "" : "opacity-0"}`} />
      {state === "image" && <Render name="step-4" eager className="absolute inset-0 mx-auto h-full w-auto" />}
      <noscript><img src="/3d/step-4.webp" alt="" className="absolute inset-0 mx-auto h-full w-auto" /></noscript>
      {state === "live" && <p aria-hidden="true" className="pointer-events-none absolute bottom-32 right-8 hidden text-sm text-white/65 lg:block">↔ {hint}</p>}
    </div>
  );
}
