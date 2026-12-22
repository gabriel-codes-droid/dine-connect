/** Line drawing of a laid table seen from above. Decorative: sits behind content on aubergine panels. */
export default function TableSetting({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 900 700"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
    >
      {/* Plate */}
      <circle cx="450" cy="370" r="250" />
      <circle cx="450" cy="370" r="238" />
      <circle cx="450" cy="370" r="168" />
      <circle cx="450" cy="370" r="158" />
      {/* Fork */}
      <path d="M96 150v112c0 30 18 46 34 50l-6 250c0 20 32 20 32 0l-6-250c16-4 34-20 34-50V150" />
      <path d="M125 150v104M155 150v104" />
      {/* Knife */}
      <path d="M764 562c0 20 32 20 32 0V150c-34 20-52 82-52 150 0 26 6 42 20 48z" />
      {/* Spoon */}
      <path d="M846 300c-24 0-38-32-38-72s14-78 38-78 38 38 38 78-14 72-38 72zM838 300l-6 262c0 20 28 20 28 0l-6-262" />
      {/* Glass */}
      <circle cx="716" cy="78" r="66" />
      <circle cx="716" cy="78" r="54" />
      <circle cx="716" cy="78" r="16" />
    </svg>
  );
}
