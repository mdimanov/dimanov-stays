import { SVGProps } from "react";

const base = {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function PawIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <ellipse cx="6.5" cy="10" rx="1.8" ry="2.4" />
      <ellipse cx="10" cy="5.8" rx="1.8" ry="2.4" />
      <ellipse cx="14" cy="5.8" rx="1.8" ry="2.4" />
      <ellipse cx="17.5" cy="10" rx="1.8" ry="2.4" />
      <path d="M12 11c-3 0-5.5 3-5.5 5.2 0 1.6 1.3 2.3 2.6 2.3 1 0 1.8-.5 2.9-.5s1.9.5 2.9.5c1.3 0 2.6-.7 2.6-2.3C17.5 14 15 11 12 11Z" />
    </svg>
  );
}

export function CigaretteIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect x="2.5" y="14" width="14" height="4" rx="1" />
      <path d="M13 14v4" />
      <path d="M19.5 14v4M22 14v4" />
      <path d="M19.5 10.5c0-1.2 1-1.6 1-2.8s-1-1.6-1-2.7" />
    </svg>
  );
}

export function PinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect x="8" y="2.5" width="8" height="2.5" rx="1" />
      <path d="M10 5v5.5L7 14.5h10L14 10.5V5" />
      <path d="M12 14.5v7" />
    </svg>
  );
}
