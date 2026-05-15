import { describe, expect, it } from "vitest";
import { detectChapters } from "./chapter-detector";

describe("detectChapters", () => {
  it("detects explicit chapter headings", () => {
    const text = `
      Chapter 1: Foundations
      ${"atoms ".repeat(120)}
      Chapter 2: Practice
      ${"problems ".repeat(120)}
    `;

    const chapters = detectChapters(text);

    expect(chapters).toHaveLength(2);
    expect(chapters[0].title).toContain("Chapter 1");
    expect(chapters[1].title).toContain("Chapter 2");
  });

  it("falls back to part chunks when headings are absent", () => {
    const chapters = detectChapters("learning ".repeat(2500));
    expect(chapters.length).toBeGreaterThan(0);
    expect(chapters[0].title).toBe("Part 1");
  });
});
