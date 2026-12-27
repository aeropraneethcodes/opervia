import { type Policy } from "./model"
export const sections = (p: Policy) =>
  p.text
    .split(/\n+/)
    .flatMap(
      (paragraph) =>
        paragraph.match(/.{1,580}(?:(?:[.!?]|\s)(?=\s|$)|$)|.{1,580}(?:\s|$)|.{1,580}/g) || [],
    )
    .map((x) => x.trim())
    .filter(Boolean)
const ignored = new Set(
  "is it here how where what when were will can am if we you us them he she our does may from this that the by so want his her do be able as to before after has have get guest guests please customer policy help tell me procedure need should would at was my did they know an might ask of about for like who with on are its and happen time room rooms there give find today request open offer available possible approve start end stop hotel much more any in out new or if someone could their allow allowed rule rules work starts ends supposed arrive arriving asking wants needs look looking trying take explain process like someone say tell make handle situation forget forgot bring bringing find looking happen happens use using got provide provided served serve doing allowed required need available".split(
    " ",
  ),
)
const noun = (x: string) => (x.length >= 4 && !x.endsWith("ss") ? x.replace(/s$/, "") : x)
const words = (q: string) => [
  ...new Set(
    q
      .toLowerCase()
      .replace(/\bcheck(?:ing|ed)?[\s-]*(in|out)\b/g, "check$1")
      .replace(/\b(?:get into (?:my|the|our) room|arrival time)\b/g, "checkin")
      .replace(/\b(?:wi[ -]?fi|internet|network)\b/g, "wifi")
      .replace(/\b(?:bags?|suitcases?|baggage)\b/g, "luggage")
      .replace(/\b(?:breakfasts?|morning meal)\b/g, "breakfast")
      .replace(/\b(?:key[ -]?cards?|keys?)\b/g, "key")
      .replace(/\b(?:loud|noisy|disturbance)\b/g, "noise")
      .replace(/\bpark(?:ing)?\b/g, "parking")
      .replace(/\b(?:dnd|do[ -]not[ -]disturb)\b/g, "donotdisturb")
      .replace(/\b(?:early arrivals?|arriv(?:e|ing|ed) early)\b/g, "early checkin")
      .replace(/\b(?:late departure|leav(?:e|ing) late)\b/g, "late checkout")
      .replace(/\b(?:left behind|misplaced)\b/g, "lost")
      .replace(/\b(?:towels?|sheets?|bedding|linens?)\b/g, "linen")
      .replace(/\b(?:store|storing|storage)\b/g, "storage")
      .replace(/\b(?:dogs?|cats?|animals?|pets?)\b/g, "pet")
      .replace(/\b(?:handoff|hand off|hand over)\b/g, "handover")
      .replace(/\b(?:extend|extension)\b/g, "late")
      .replace(/\b(?:charge|costs?|price|prices|fees?|rate|rates)\b/g, "fee")
      .replace(/\$[0-9]+/g, "priced")
      .replace(/\b(?:free|complimentary)\b/g, "free")
      .replace(/[^a-z0-9]/g, " ")
      .split(/\s+/)
      .filter((x) => x.length > 1 && !ignored.has(x))
      .map(noun),
  ),
]
export type Hit = { text: string; source: string; title: string; section: number; score: number }
export type Choose = (question: string, hits: Hit[]) => Promise<number | null>
// If a question includes a distinct subject, do not substitute an adjacent policy for that subject.
const subjects = new Set(
  "pet pool spa allergy fire emergency liquor smoking refund disability wheelchair accessible gym taxi airport shuttle weather transportation bike bicycle children child childproof parking laundry tax credit cash dinner lunch breakfast seafood dietary gluten vegan vegetarian deposit cancellation payment card passport age password eviction compensation discount refund minibar invoice receipt elevator crib medicine security injury billing damage policy"
    .split(" ")
    .map(noun),
)
function covers(word: string, lex: Set<string>) {
  if (lex.has(word)) return true
  if (word === "fee" || word === "free") return lex.has("fee") || lex.has("free") || lex.has("priced")
  if (word === "lost" && lex.has("key")) return lex.has("replacement") || lex.has("missing")
  if (word === "weekend" || word === "sunday" || word === "saturday" || word === "weekday")
    return lex.has("daily")
  return false
}
export function lookup(docs: Policy[], q: string) {
  const query = words(q)
  if (!query.length) return []
  const parts = docs.flatMap((p) =>
    sections(p).map((text, i) => ({
      text,
      source: p.id,
      title: p.title,
      section: i + 1,
      head: words(p.title),
      body: words(text),
    })),
  )
  const idf = new Map(
    query.map((w) => [
      w,
      Math.log(
        2 + parts.length / (1 + parts.filter((t) => t.head.includes(w) || t.body.includes(w)).length),
      ),
    ]),
  )
  const scores: Hit[] = []
  for (const { text, source, title, section, head, body } of parts) {
    const lex = new Set([...head, ...body])
    const matches = query.filter((w) => covers(w, lex))
    const headHits = matches.filter((w) => head.includes(w))
    if (!matches.length) continue
    if (query.some((w) => (subjects.has(w) || ["fee", "free", "key"].includes(w)) && !covers(w, lex)))
      continue
    if (
      !headHits.length &&
      (matches.length < Math.min(query.length, 2) || matches.length / query.length < 0.6)
    )
      continue
    if (matches.length < query.length * 0.48) continue
    if (!headHits.length && matches.length === 1 && body.length > 65) continue
    if (
      matches.length === 1 &&
      query.length > 1 &&
      ["checkout", "checkin", "early", "late", "lost", "service", "shift"].includes(matches[0])
    )
      continue
    if (
      body.length > 110 &&
      headHits.length &&
      !query.some((w) => body.includes(w)) &&
      parts.filter((p) => p.source === source).length > 1
    )
      continue
    let score = matches.reduce((v, w) => v + (head.includes(w) ? 4 : 1) * (idf.get(w) || 1), 0)
    if (query.includes("key") && head.includes("key")) score += 6
    if (query.includes("lost") && query.includes("key") && !head.includes("key")) continue
    if (query.includes("weekend") && head.includes("weekend")) score += 15
    scores.push({ text, source, title, section, score })
  }
  return scores.sort((a, b) => b.score - a.score).slice(0, 5)
}
export function rankTitle(q: string, title: string) {
  const search = words(q),
    head = words(title)
  return head.reduce((n, w) => n + (search.includes(w) ? 1 : 0), 0)
}
