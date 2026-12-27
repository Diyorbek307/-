/** Десять тонких линий сходятся в одну: рисунок к заголовку «Один поставщик вместо десяти» */
export function Converge() {
  return (
    <svg viewBox="0 0 600 270" className="w-full" fill="none" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => {
        const y = 9 + i * 28;
        return (
          <g key={i} stroke="currentColor">
            <path strokeWidth="2" d={`M14 ${y}H120C250 ${y} 230 135 350 135`} />
            <path fill="currentColor" stroke="none" d={`M0 ${y - 7}h14v14H0z`} />
          </g>
        );
      })}
      <path stroke="var(--color-accent)" strokeWidth="16" d="M345 135H560" />
      <path fill="var(--color-accent)" d="M552 105h48v60h-48z" />
    </svg>
  );
}
