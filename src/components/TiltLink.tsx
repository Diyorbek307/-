"use client";
import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";

/** Ссылка-карточка, которая наклоняется за курсором */
export function TiltLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const move = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = e.currentTarget;
    const r = el.parentElement!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.dataset.tilt = "";
    el.style.transform = `perspective(800px) rotateX(${-y * 16}deg) rotateY(${x * 20}deg)`;
  };
  const leave = (e: PointerEvent<HTMLAnchorElement>) => {
    delete e.currentTarget.dataset.tilt;
    e.currentTarget.style.transform = "";
  };
  return <Link href={href} className={`card-3d ${className}`} onPointerMove={move} onPointerLeave={leave}>{children}</Link>;
}
