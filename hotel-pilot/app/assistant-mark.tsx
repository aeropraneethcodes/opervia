"use client"
import { useId } from "react"

// Pip, Stayline's illustrated guide. The arched badge echoes the Stayline mark.
export function AssistantMark({ active = false }: { active?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  return (
    <span className={"assistant-mark" + (active ? " is-searching" : "")} aria-hidden="true">
      <svg viewBox="0 0 96 96" fill="none">
        <defs>
          <linearGradient id={id + "cap"} x1="20" y1="16" x2="72" y2="41" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E3E8FF"/><stop offset="1" stopColor="#96A9E8"/>
          </linearGradient>
          <linearGradient id={id + "face"} x1="14" y1="33" x2="65" y2="79" gradientUnits="userSpaceOnUse">
            <stop stopColor="#A6B9F6"/><stop offset=".58" stopColor="#7796E2"/><stop offset="1" stopColor="#5978C2"/>
          </linearGradient>
          <linearGradient id={id + "edge"} x1="65" y1="38" x2="85" y2="66" gradientUnits="userSpaceOnUse">
            <stop stopColor="#526FAF"/><stop offset="1" stopColor="#273D72"/>
          </linearGradient>
        </defs>
        <ellipse cx="49" cy="82" rx="29" ry="4" fill="#203564" opacity=".16"/>
        <g className="cube-body">
          <path d="M17 29 36 17 Q39 15 43 16 L77 23 Q82 24 83 29 L84 59 Q84 63 80 66 L66 77 Q63 80 58 79 L21 70 Q16 69 15 64 L12 37 Q12 32 17 29Z" fill="#344D89"/>
          <path d="m16 30 20-13q3-2 7-1l34 7q5 1 6 5L64 43 15 33Z" fill={`url(#${id}cap)`}/>
          <path d="m64 42 19-14 1 31q0 4-4 7L66 77q-2 2-5 2Z" fill={`url(#${id}edge)`}/>
          <path d="M16 30 60 39q5 1 5 6l-2 30q0 5-5 4l-37-9q-5-1-6-6l-3-27q0-6 4-7Z" fill={`url(#${id}face)`}/>
          <path d="m17 32 42 9q3 1 4 4" stroke="#EDF1FF" strokeOpacity=".7" strokeWidth="1.5" strokeLinecap="round"/>
          <g className="cube-eyes">
            <path d="M27 44q0-4 3-4t4 5l1 4q0 4-3 4t-4-5Z M45 48q0-4 3-4t4 5l1 4q0 4-3 4t-4-5Z" fill="#1D315D"/>
            <circle cx="30" cy="43" r="1.2" fill="#EFF4FF"/><circle cx="48" cy="47" r="1.2" fill="#EFF4FF"/>
          </g>
          <path d="M34 58q5 8 13 4" stroke="#243B6C" strokeWidth="2.2" strokeLinecap="round"/>
          <path d="m22 54 4 1m28 5 4 1" stroke="#D2C7F6" strokeWidth="2.5" strokeLinecap="round"/>
          <path d="m70 50 9-6v12q0 3-3 5l-6 5Z" fill="#243B6D" opacity=".65"/>
          <g transform="translate(70 47) scale(.09 .15)" fill="#E5D4AA"><path d="M8 100V45C8 21 26 4 48 4S88 21 88 45V100H68C80 90 83 77 75 66C69 56 55 49 43 42C33 36 32 28 40 22C50 14 68 20 74 38L77 38C73 17 61 11 47 12C29 13 18 26 20 42C22 56 36 63 50 71C61 78 65 84 61 91C56 100 39 97 30 88C25 83 22 77 20 70H17V100Z"/></g>
          <path d="m35 22 27 6" stroke="#F0F3FF" strokeOpacity=".75" strokeWidth="1.6" strokeLinecap="round"/>
        </g>
        {active && (
          <g className="cube-antennas" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#354E87" strokeWidth="2.2">
              <path d="M36 19 34 10M61 23 64 13"/>
              <circle cx="34" cy="9" r="2.5" fill="#DCE7FF"/>
              <circle cx="64" cy="12" r="2.5" fill="#DCE7FF"/>
            </g>
            <g className="cube-signal" stroke="#8FA9EE" strokeWidth="1.8">
              <path d="M28 9q0-5 5-7m7 5q3 3 2 7M58 10q2-5 7-6m5 8q1 4-2 7"/>
            </g>
          </g>
        )}
      </svg>
    </span>
  )
}
