const colors = ["#25496c", "#594766", "#315669", "#69503d", "#414f80", "#405870"]
export function propertyMark(name: string) {
  const words = name.trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const number = words.find(w => /^\d{1,2}$/.test(w))
  const text = number || (words.length > 1 ? Array.from(words[0])[0] + Array.from(words[1])[0] : (words[0] || "S").slice(0, 2)).toLocaleUpperCase()
  let hash = 0
  for (const char of name.toLowerCase().trim()) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return { text, color: colors[hash % colors.length] }
}
