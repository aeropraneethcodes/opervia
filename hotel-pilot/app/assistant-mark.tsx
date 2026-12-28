"use client"
import { useId } from "react"

// A small, original isometric character for the workspace assistant.
export function AssistantMark({ active = false }: { active?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  return (
    <span className={"assistant-mark" + (active ? " is-searching" : "")} aria-hidden="true">
      <svg viewBox="0 0 80 80" fill="none">
        <defs>
          <linearGradient id={id + "top"} x1="12" y1="18" x2="65" y2="37" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D7E6FF"/><stop offset="1" stopColor="#829FE4"/>
          </linearGradient>
          <linearGradient id={id + "front"} x1="15" y1="32" x2="50" y2="70" gradientUnits="userSpaceOnUse">
            <stop stopColor="#91AFF0"/><stop offset="1" stopColor="#5677C5"/>
          </linearGradient>
          <linearGradient id={id + "side"} x1="49" y1="39" x2="69" y2="60" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4E70B8"/><stop offset="1" stopColor="#263F79"/>
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="70" rx="24" ry="4" fill="#263F79" opacity=".13"/>
        <g className="cube-body">
          <path d="M13 28 39 13 Q41 12 44 14 L65 26 Q68 28 68 31 V52 Q68 55 65 57 L44 70 Q41 72 38 70 L15 57 Q12 55 12 52 V32 Q12 29 13 28Z" fill="#4966AA"/>
          <path d="M14 28 39 13 Q41 12 44 14 L65 26 Q68 28 65 30 L42 44Z" fill={`url(#${id}top)`}/>
          <path d="M12 31 Q12 28 15 30 L42 44 V71 Q40 72 38 70 L15 57 Q12 55 12 52Z" fill={`url(#${id}front)`}/>
          <path d="M42 44 68 29 V52 Q68 55 65 57 L44 70 Q43 71 42 71Z" fill={`url(#${id}side)`}/>
          <path d="m16 30 25 14 24-15" stroke="#E5EEFF" strokeOpacity=".55" strokeWidth="1.5" strokeLinejoin="round"/>
          <g className="cube-eyes" fill="#142C56">
            <ellipse cx="23" cy="44" rx="2.7" ry="4.1" transform="rotate(-24 23 44)"/>
            <ellipse cx="34" cy="50" rx="2.7" ry="4.1" transform="rotate(-24 34 50)"/>
          </g>
          <path d="M25 53 Q28 58 32 57" stroke="#203B70" strokeWidth="1.8" strokeLinecap="round"/>
          <path d="m52 48 9-5" stroke="#A9C2F5" strokeWidth="2" strokeLinecap="round" opacity=".65"/>
        </g>
      </svg>
    </span>
  )
}
