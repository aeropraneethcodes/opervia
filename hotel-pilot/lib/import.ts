export async function extract(file: File) {
  if (file.size > 8 * 1024 * 1024) throw Error("Choose a file under 8 MB.")
  const ext = file.name.split(".").pop()?.toLowerCase()
  const data = await file.arrayBuffer()
  let text = ""
  if (ext === "txt" || ext === "md") text = new TextDecoder().decode(data)
  else if (ext === "docx") {
    const { unzipSync, strFromU8 } = await import("fflate")
    const xml = unzipSync(new Uint8Array(data), {
      filter: (f) => f.name === "word/document.xml" && f.originalSize < 3 * 1024 * 1024,
    })["word/document.xml"]
    if (!xml)
      throw Error("This Word document is too large or missing its text. Paste an excerpt instead.")
    const doc = new DOMParser().parseFromString(strFromU8(xml), "application/xml")
    text = Array.from(doc.getElementsByTagNameNS("*", "p"))
      .map((p) =>
        Array.from(p.getElementsByTagNameNS("*", "t"))
          .map((t) => t.textContent)
          .join(""),
      )
      .join("\n")
  } else if (ext === "pdf") {
    const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs")
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs"
    const doc = await pdf.getDocument({
      data: new Uint8Array(data),
      isEvalSupported: false,
      useSystemFonts: true,
    }).promise
    try {
      if (doc.numPages > 60) throw Error("Choose a PDF up to 60 pages.")
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n),
          content = await page.getTextContent()
        text += content.items.map((item) => ("str" in item ? item.str : "")).join(" ") + "\n"
      }
    } finally {
      await doc.destroy()
    }
  } else throw Error("Choose a text PDF, DOCX, TXT or Markdown file.")
  text = text
    .replaceAll("\0", "")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
  if (!text) throw Error("No selectable text found. Paste the procedure or use a text document.")
  if (text.length > 40000)
    throw Error("This text exceeds 40,000 characters. Import one section at a time.")
  return text
}
