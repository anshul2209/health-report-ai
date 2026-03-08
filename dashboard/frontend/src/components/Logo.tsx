interface LogoProps {
  className?: string
  size?: number
}

export default function Logo({ className = '', size = 36 }: LogoProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <defs>
        <linearGradient id="logo-accent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent2)" />
        </linearGradient>
        <linearGradient id="logo-subtle" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
          <stop offset="100%" stopColor="var(--accent2)" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      {/* Document shape */}
      <path
        d="M8 4h16l8 8v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
        fill="var(--surface2)"
        stroke="var(--border)"
        strokeWidth="1.2"
      />
      <path d="M24 4v8h8" stroke="var(--border)" strokeWidth="1.2" fill="none" />
      {/* Pulse / vital line through document */}
      <path
        d="M12 20h3l2-6 2 8 2-4h3"
        stroke="url(#logo-accent)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Subtle grid lines (digitized data) */}
      <path d="M12 26h10" stroke="url(#logo-subtle)" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M12 30h6" stroke="url(#logo-subtle)" strokeWidth="0.8" strokeLinecap="round" />
    </svg>
  )
}
