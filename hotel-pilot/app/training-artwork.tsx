import type { Role } from "@/lib/cases"

// Original line illustrations for the practice library. Decorative only.
export function TrainingArtwork({ role }: { role: Role }) {
  return (
    <div className="training-art" aria-hidden="true">
      <svg viewBox="0 0 360 150" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 125H340" opacity=".3"/>
        {role === "Front desk" ? <>
          <path d="M78 113h122q5 0 5 5v4H73v-4q0-5 5-5Z M87 109q5-30 45-33 44 0 56 33Z M132 76v-8m-9 0h18q0-5-9-5t-9 5Z"/>
          <path d="M98 102q8-17 25-20" opacity=".55"/>
          <path d="m215 71 53-14 13 42-53 14Z M224 76l36-10m-32 17 21-6m-19 14 29-8"/>
        </> : role === "Housekeeping" ? <>
          <path d="M83 103q-8 4-6 12 1 7 13 8h162q12 0 14-8 2-8-10-13L121 97Z M89 81q-10 3-10 12 0 8 12 10h158q11-1 12-10 1-8-10-12l-127-6Z M102 61q-10 4-10 12 1 7 12 9h138q10-1 11-9 1-8-10-12l-115-5Z"/>
          <path d="m106 69 116 1m-126 23 139 1m-143 20 148 1" opacity=".55"/>
        </> : <>
          <path d="m100 40 117-8 7 85-117 8Z M127 37l-1-8 54-4 1 9 M119 55l8 6 11-14m9 8 54-4m-79 22 8 6 11-14m9 8 54-4m-80 22 8 6 11-14m9 8 53-4"/>
          <path d="m242 111 26-62 7 3-26 62-9 8Z m1 0 6 3"/>
        </>}
      </svg>
      <span>{role} practice</span>
    </div>
  )
}
