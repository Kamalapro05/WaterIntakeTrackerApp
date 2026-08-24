export default function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle cx="24" cy="24" r="23" fill="#0B5263" />
      <circle cx="24" cy="24" r="23" fill="none" stroke="#35C4D7" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M24 9.5C24 9.5 14.8 20.6 14.8 27a9.2 9.2 0 0 0 18.4 0C33.2 20.6 24 9.5 24 9.5Z"
        fill="#35C4D7"
      />
      <path d="M19.6 27.6a4.4 4.4 0 0 0 3.7 4.3" stroke="#E9F6F7" strokeWidth="2.3" strokeLinecap="round" fill="none" />
      <path
        d="M15.5 40.2c2.1 0 2.1 1.5 4.25 1.5s2.15-1.5 4.25-1.5 2.15 1.5 4.25 1.5 2.1-1.5 4.25-1.5"
        stroke="#8EDAE6"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
