const BODY = 'M26.5 8.2c4.6 3 6.2 8.8 3.8 13.6-2.2 4.3-6.6 6-10.9 6.3-2.6.2-4.7.9-6.9 2.5.6-2.5 1.7-4.3 3.5-5.7 3-2.4 3.9-4.6 3.8-7.8-.1-4.5 2.9-8.8 6.7-8.9z';
const FINS = 'M30.5 15.5c2.6-.4 4.5.3 5.9 2-2 1.2-4.3 1.4-6.3.4z M19.9 14.8c-2-1.7-4-2.2-6.1-1.5 1.1 2.1 3 3.3 5.8 3.4z M13.2 29.4c-3.3-.5-5.8.4-7.7 2.6 2.3.5 4.2.4 5.7-.3-.6 1.6-.6 3.3 0 5.2 2.4-1.6 3.5-4 3.2-7z';
const PATCHES = 'M24 9c2.3 1.2 5.3 1 7 3.5-.6 2.6-3.2 3.7-6 3.3-2.5-.4-4-1.8-4.3-3.3.7-1.7 1.9-3 3.3-3.5z M22 21.5c2.6-1.6 6-1.4 8.5-.4-1.4 3.4-4.5 5.7-8 6.6-2.3-1.6-2.7-4.2-.5-6.2z';

/** App mark: one koi, seen from above, curling through black water. */
export default function BrandMark({ className = '' }) {
  return (
    <svg className={`brand-mark ${className}`} viewBox="0 0 40 40" aria-hidden="true">
      <clipPath id="koi-mark">
        <path d={BODY} />
      </clipPath>
      <rect width="40" height="40" rx="12" fill="#141415" />
      <g transform="translate(-2.99 -4.97) scale(1.1)">
        <path d={FINS} fill="#e9dccb" />
        <path d={BODY} fill="#fffaf2" />
        <path d={PATCHES} fill="#e8472b" clipPath="url(#koi-mark)" />
        <circle cx="24.3" cy="10.4" r=".8" fill="#141415" />
        <circle cx="28.6" cy="11.2" r=".8" fill="#141415" />
      </g>
    </svg>
  );
}
