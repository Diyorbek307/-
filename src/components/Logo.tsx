export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-2xl font-extrabold leading-none tracking-wide">
      <svg viewBox="0 0 18 18" className="size-5" aria-hidden="true">
        <path fill="currentColor" d="M0 0h18v4H0zM0 14h18v4H0z" />
        <path fill="var(--color-accent)" d="M0 7h13v4H0z" />
      </svg>
      ENTERTRADE
    </span>
  );
}
