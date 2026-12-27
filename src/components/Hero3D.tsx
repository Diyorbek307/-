"use client";
import { useEffect, useRef, useState } from "react";
import { Render } from "./Render";

/** Живая 3D-сцена. Библиотека загружается после текста и не задерживает открытие страницы. */
export function Hero3D({ hint }: { hint: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"loading" | "live" | "image">("loading");

  useEffect(() => {
    const el = holder.current!;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const start = async () => {
      try {
        const { startScene, loadModels } = await import("@/three/heroScene.ts");
        await loadModels();
        if (cancelled) return;
        dispose = await startScene(el, matchMedia("(prefers-reduced-motion: reduce)").matches);
        await Promise.allSettled(poster.current!.getAnimations().map((a) => a.finished)); // грузовик должен доехать
        if (cancelled) return dispose();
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
      {/* Пустой грузовик въезжает сразу, пока готовится живая сцена */}
      {state !== "image" && (
        <div className="scene-mask pointer-events-none absolute inset-0 lg:bottom-24">
          <img ref={poster} src="/3d/hero.webp" width={1452} height={800} alt="" fetchPriority="high" className="hero-poster size-full object-contain" />
        </div>
      )}
      <div ref={holder} aria-hidden="true" className={`scene-mask relative size-full cursor-grab touch-pan-y transition-opacity duration-500 active:cursor-grabbing ${state === "live" ? "" : "opacity-0"}`} />
      {state === "image" && <Render name="step-4" eager className="absolute inset-0 mx-auto h-full w-auto" />}
      {state === "live" && <p aria-hidden="true" className="pointer-events-none absolute bottom-32 right-8 hidden text-sm text-white/65 lg:block">↔ {hint}</p>}
    </div>
  );
}
