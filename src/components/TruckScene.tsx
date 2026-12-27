import type { ReactNode } from "react";

const W = "#fff", G = "#aeb5bd", D = "#1b1e22", A = "var(--color-accent)";

/** Восемь товаров в порядке слов home.words. Каждый рисунок занимает поле 98 × 82. */
const goods: ReactNode[] = [
  // газоблок
  <g key="0" fill={W}><path d="M2 42h46v40H2zM51 42h46v40H51z" /><path fill={G} d="M26 0h46v39H26z" /></g>,
  // трубы
  <g key="1" fill="none" stroke={A} strokeWidth="7">{[[17, 65], [49, 65], [81, 65], [33, 39], [65, 39], [49, 13]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="11" />)}</g>,
  // кабель
  <g key="2" fill="none"><circle cx="49" cy="41" r="38" stroke={W} strokeWidth="6" /><circle cx="49" cy="41" r="26" stroke={A} strokeWidth="4" /><circle cx="49" cy="41" r="19" stroke={A} strokeWidth="4" /><circle cx="49" cy="41" r="8" fill={W} /></g>,
  // утеплитель
  <g key="3" fill={G}><path d="M3 4h92v23H3zM3 58h92v23H3z" /><path fill={W} d="M3 31h92v23H3z" /></g>,
  // светильники
  <g key="4"><path fill={W} d="M8 6h82v50H8zM45 56h8v18H45zM24 74h50v8H24z" /><path fill={A} d="M17 15h64v32H17z" /></g>,
  // плитка
  <g key="5">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} fill={i % 2 ? G : W} d={`M${2 + (i % 3) * 32} ${18 + Math.floor(i / 3) * 32}h30v30h-30z`} />)}</g>,
  // инструмент
  <g key="6"><path fill={A} d="M20 12h46v26H20zM24 38h20l-4 26H20z" /><path fill={W} d="M66 17h10v16H66zM76 22h20v6H76zM12 64h36v17H12z" /></g>,
  // ноутбуки
  <g key="7"><path fill={W} d="M14 12h70v50H14z" /><path fill={D} d="M20 18h58v38H20z" /><path fill={A} d="M28 26h30v5H28zM28 36h20v5H28z" /><path fill={G} d="M2 66h94l-6 12H8z" /></g>,
];

const Wheel = ({ x }: { x: number }) => (
  <g className="scene-wheel">
    <circle cx={x} cy="262" r="27" fill="#0f1113" stroke={G} strokeWidth="5" />
    <path stroke={G} strokeWidth="4" d={`M${x - 13} 262h26M${x} 249v26`} />
  </g>
);

/** Грузовик, в который по очереди падают товары. Чистый CSS: см. блок scene в globals.css */
export function TruckScene() {
  return (
    <svg viewBox="0 0 640 312" className="w-full" aria-hidden="true">
      <g className="scene-road"><path stroke={G} strokeWidth="4" strokeDasharray="44 26" d="M-700 302H1340" /></g>
      <g className="scene-truck">
        <g className="scene-body">
          {goods.map((art, i) => (
            <g key={i} transform={`translate(${32 + (i % 4) * 103} ${i < 4 ? 146 : 58})`}>
              <g className="scene-item" style={{ animationDelay: `${600 + i * 360}ms` }}>{art}</g>
            </g>
          ))}
          <path fill={A} d="M18 232h440v16H18z" />
          <path fill={W} d="M18 128h8v104h-8zM444 104h10v128h-10z" />
          <path fill={W} d="M466 118h78l46 62v68H466z" />
          <path fill={D} d="M482 134h54l33 46h-87z" />
          <path fill={A} d="M574 208h16v16h-16z" />
        </g>
        <Wheel x={92} /><Wheel x={156} /><Wheel x={526} />
      </g>
    </svg>
  );
}
