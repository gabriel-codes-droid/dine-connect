export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-primary-600" />
      <path d="M10 8.5h5.5a7.5 7.5 0 0 1 0 15H10z" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="15.5" cy="16" r="2.25" fill="#fff" />
    </svg>
  );
}

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="text-lg font-bold tracking-tight">DineConnect</span>
    </span>
  );
}
