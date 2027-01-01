const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "lib", "quran", "mushaf-assets.ts");
const lines = [
  'import type { MushafFontMetrics, MushafLine } from "./mushaf-layout";',
  "",
  "export type MushafPageData = {",
  "  page: number;",
  "  linesPerPage: number;",
  "  fontAsset: string;",
  "  lineCount: number;",
  "  lines: MushafLine[];",
  "};",
  "",
  "export const TOTAL_MUSHAF_PAGES = 604;",
  "",
  "const PAGE_DATA_LOADERS: Record<number, () => MushafPageData> = {",
];

for (let page = 1; page <= 604; page += 1) {
  lines.push(
    `  ${page}: () => require("../../assets/quran/mushaf-poc/page-${page}.json") as MushafPageData,`,
  );
}

lines.push(
  "};",
  "",
  "const FONT_METRIC_LOADERS: Record<number, () => MushafFontMetrics> = {",
);
for (let page = 1; page <= 604; page += 1) {
  lines.push(
    `  ${page}: () => require("../../assets/quran/mushaf-poc/font-metrics-p${page}.json") as MushafFontMetrics,`,
  );
}

lines.push(
  "};",
  "",
  "const FONT_LOADERS: Record<number, () => number> = {",
);
for (let page = 1; page <= 604; page += 1) {
  lines.push(
    `  ${page}: () => require("../../assets/quran/mushaf-poc/fonts/p${page}.ttf") as number,`,
  );
}

lines.push(
  "};",
  "",
  "const pageCache = new Map<number, MushafPageData>();",
  "const metricCache = new Map<number, MushafFontMetrics>();",
  "",
  "export function clampMushafPage(pageNumber: number) {",
  "  return Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.trunc(pageNumber)));",
  "}",
  "",
  "export function getMushafFontFamily(pageNumber: number) {",
  "  return `MushafPage${clampMushafPage(pageNumber)}`;",
  "}",
  "",
  "export function getMushafPage(pageNumber: number) {",
  "  const page = clampMushafPage(pageNumber);",
  "  const cached = pageCache.get(page);",
  "  if (cached) return cached;",
  "  const loaded = PAGE_DATA_LOADERS[page]?.();",
  "  if (!loaded) throw new Error(`Missing Mushaf page data for page ${page}`);",
  "  pageCache.set(page, loaded);",
  "  return loaded;",
  "}",
  "",
  "export function getMushafFontMetrics(pageNumber: number) {",
  "  const page = clampMushafPage(pageNumber);",
  "  const cached = metricCache.get(page);",
  "  if (cached) return cached;",
  "  const loaded = FONT_METRIC_LOADERS[page]?.();",
  "  if (!loaded) throw new Error(`Missing Mushaf font metrics for page ${page}`);",
  "  metricCache.set(page, loaded);",
  "  return loaded;",
  "}",
  "",
  "export function getMushafFontAsset(pageNumber: number) {",
  "  const page = clampMushafPage(pageNumber);",
  "  const loaded = FONT_LOADERS[page]?.();",
  "  if (!loaded) throw new Error(`Missing Mushaf font for page ${page}`);",
  "  return loaded;",
  "}",
  "",
  "export function getMushafNeighborPageNumbers(pageNumber: number) {",
  "  const page = clampMushafPage(pageNumber);",
  "  return [page - 1, page, page + 1].filter((number) => number >= 1 && number <= TOTAL_MUSHAF_PAGES);",
  "}",
  "",
);

fs.writeFileSync(output, lines.join("\n"), "utf8");
