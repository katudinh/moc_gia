import type { SVGProps } from 'react';

/** The design's account icon: a person with an exclamation mark (not in Lucide). */
export function UserAlertIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="11.5" cy="8.75" r="4.25" />
      <path d="M3.5 23.5v-1.25A5.25 5.25 0 0 1 8.75 17h5.5a5.25 5.25 0 0 1 5.25 5.25v1.25Z" />
      <path d="M24.5 6v8.5" />
      <path d="M24.5 19.25v.25" strokeWidth="2.5" />
    </svg>
  );
}
