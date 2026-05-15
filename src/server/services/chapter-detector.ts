export type DetectedChapter = {
  title: string;
  text: string;
  startPage?: number;
  endPage?: number;
  confidence: number;
};

const headingPattern =
  /(?:^|\n)\s*((?:chapter|unit|module|part)\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)(?:\s*[:.\-]\s*.+)?|[0-9]{1,2}\.\s+[A-Z][^\n]{4,90})\s*(?:\n|$)/gi;

export function detectChapters(rawText: string): DetectedChapter[] {
  const text = normalizeText(rawText);
  const matches = [...text.matchAll(headingPattern)];

  if (matches.length < 2) {
    return splitBySize(text);
  }

  const chapters: DetectedChapter[] = [];
  for (let index = 0; index < matches.length; index += 1) {
    const current = matches[index];
    const next = matches[index + 1];
    const start = current.index ?? 0;
    const end = next?.index ?? text.length;
    const title = cleanTitle(current[1] ?? `Part ${index + 1}`);
    const chapterText = text.slice(start, end).replace(current[0], "").trim();

    if (chapterText.length > 300) {
      chapters.push({
        title,
        text: chapterText,
        confidence: title.toLowerCase().startsWith("chapter") ? 0.86 : 0.7
      });
    }
  }

  return chapters.length > 0 ? chapters : splitBySize(text);
}

function splitBySize(text: string) {
  const words = text.split(/\s+/).filter(Boolean);
  const target = 2200;
  const chapters: DetectedChapter[] = [];

  for (let i = 0; i < words.length; i += target) {
    const chunk = words.slice(i, i + target).join(" ");
    if (chunk.trim().length > 0) {
      chapters.push({
        title: `Part ${chapters.length + 1}`,
        text: chunk,
        confidence: 0.42
      });
    }
  }

  return chapters.length > 0
    ? chapters
    : [{ title: "Part 1", text: "No extractable text was found. OCR support can be enabled in the Python worker.", confidence: 0.1 }];
}

function normalizeText(value: string) {
  return value.replace(/\r/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function cleanTitle(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, 120);
}
