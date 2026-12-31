const artwork = {
  bio: (
    <>
      <circle cx="18" cy="9" r="7.5" fill="#e66546" />
      <path fill="#0b4054" d="M3 31a15.2 14 0 0 1 30 0q0 2-2 2H5q-2 0-2-2Z" />
      <path fill="#148e97" d="M18 33V19c8 0 15 6 15 12q0 2-2 2Z" />
    </>
  ),
  menu: (
    <>
      <path fill="#de592f" d="M2 22a16 16 0 0 0 32 0zM8 30h20l-3 4H11z" />
      <path fill="#0b6570" d="M16 20C4 20 3 12 3 7c9 0 13 5 13 13Zm3 0C18 9 24 3 33 3c0 10-5 17-14 17Z" />
    </>
  ),
  poster: (
    <>
      <path fill="#183e92" d="m2 9 19-7 9 24-19 7z" />
      <path fill="#ff9956" d="M13 7h20v26H13z" />
      <path fill="#962f36" d="m13 7 9-2 8 21-17 5z" />
      <path fill="#fff4da" d="M23 10q0 10 9 10-9 0-9 10 0-10-9-10 9 0 9-10Z" />
    </>
  ),
  newsletter: (
    <>
      <path fill="#0b4054" d="M1 8h34L18 21zM1 12l12 9-12 8zm34 0v17l-12-8z" />
      <path fill="#13969b" d="M3 30l12-9 3 3 3-3 12 9z" />
    </>
  ),
  packaging: (
    <>
      <path fill="#ef9441" d="m18 1 16 8-16 8L2 9z" />
      <path fill="#0a4355" d="m2 12 14.5 7.5V35L2 27z" />
      <path fill="#149197" d="M34 12 19.5 19.5V35L34 27z" />
    </>
  ),
  ticket: (
    <g transform="rotate(-18 18 18)">
      <path fill="#2756a2" d="M2 7h20v22H2v-7a4 4 0 0 0 0-8z" />
      <path fill="#ef6541" d="M24 7h10v7a4 4 0 0 0 0 8v7H24z" />
      <path fill="#fff5d8" d="m14 11 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
    </g>
  ),
  receipt: (
    <>
      <path fill="#087973" d="M5 3h26v31l-7-4-6 4-6-4-7 4z" />
      <path fill="#baf3d8" d="M10 9h16v3H10zm0 6h16v3H10zm0 6h9v3h-9z" />
    </>
  ),
  campaign: (
    <>
      <path fill="#d64c2d" d="M2 14 35 2 22 35l-6-14L30 7 14 19z" />
      <path fill="#ff9b39" d="M3 33q1-12 12-11Q14 32 3 33Z" />
    </>
  ),
};

export default function UseCaseLogo({ id, size = 32 }) {
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      {artwork[id]}
    </svg>
  );
}
