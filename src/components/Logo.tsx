/** The client's logo, redrawn as a vector from the supplied picture. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 text-white ${className}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-9 shrink-0"><circle cx="50" cy="50" r="50" fill="#f05f2b"/><path fill="#f4f6f4" d="M31.3 18.5h37.3l7.9 16.7H40.8l-8.6 15.2H13.9zM32.2 50.4l9.2 15.4 8.2 16H30.9l-8.1-16zM67.3 50h18.1L68.9 81.8H50.3z"/><path fill="#f4f6f4" fillOpacity=".78" d="M33.8 50.4H49l-7.6 14.5z"/></svg>
      <span className="flex flex-col items-center leading-none">
        <span className="text-[21px] tracking-[.02em]">CHATTO</span>
        <span className="mt-[5px] ps-[.42em] text-[9px] tracking-[.42em]">TECH</span>
      </span>
    </span>
  )
}
