// A normal sign-in stays in one tab. Only a personal-device sign-in can span visits.
const hour = 3600_000
export const lifetime = 12 * hour
export const idleTime = 45 * 60_000
export const deviceLifetime = 30 * 24 * hour
