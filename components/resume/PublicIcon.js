// Marks a resume as public: a fine-lined globe with a small sparkle.
export default function PublicIcon({ className = "", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`text-bronze-text ${className}`}
      {...props}
    >
      {/* Globe, open at the top right to make room for the sparkle. */}
      <path d="M20.8 10.5A9 9 0 1 1 13.5 3.2" />
      <path d="M3 12h18M12 3c-5 5-5 13 0 18 3.200-3.200 4.300-7.600 3.200-12" />
      <path d="M18.5 1.500c.4 2.6 1.400 3.600 4 4-2.600.4-3.600 1.400-4 4-.4-2.600-1.400-3.600-4-4 2.600-.4 3.6-1.400 4-4Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
