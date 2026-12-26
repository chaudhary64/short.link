const hook = "M31.5 1H12a10 10 0 0 0-7.07 17.07l4.95-4.95A3 3 0 0 1 12 8h12.5z";

export default function Logo({ className = "w-8 h-8", ...props }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <path fill="var(--logo-ink, #0b3647)" d={`${hook} M6.5 22l12-12h7l-12 12z`} />
      <path fill="var(--logo-teal, #148e97)" d={hook} transform="rotate(180 16 16)" />
    </svg>
  );
}
