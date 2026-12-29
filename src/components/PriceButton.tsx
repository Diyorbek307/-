"use client";
import type { UnitId } from "@content/units.ts";
import { addNamedItem, useDraft } from "@/lib/requestStore.ts";

type Props = { name: string; unit: UnitId; label: string; added: string };

export function PriceButton({ name, unit, label, added }: Props) {
  const inList = useDraft().items.some((i) => i.name === name);
  return (
    <button
      type="button"
      aria-label={`${inList ? added : label}: ${name}`}
      onClick={() => addNamedItem(name, unit)}
      className={`w-full sm:w-60 [--icon-move:none] ${inList ? "btn-dark [--icon:var(--icon-check)]" : "btn-accent [--icon:var(--icon-plus)]"}`}
    >
      <span aria-live="polite">{inList ? added : label}</span>
    </button>
  );
}
