import { describe, expect, it } from "vitest";

import { formatHijriDate, stripHijriEraMarker } from "../lib/format";

const SAMPLE_DATE = new Date("2027-01-02T12:00:00Z");

describe("stripHijriEraMarker", () => {
  it("removes one era marker in Arabic and English, with or without the dash", () => {
    expect(stripHijriEraMarker("24 رجب 1448 هـ")).toBe("24 رجب 1448");
    expect(stripHijriEraMarker("26 Rajab 1448 AH")).toBe("26 Rajab 1448");
    expect(stripHijriEraMarker("شعبان ١٤٤٨ه")).toBe("شعبان ١٤٤٨");
  });

  it("leaves text without a marker unchanged", () => {
    expect(stripHijriEraMarker("جمادى الآخرة ١٤٤٧")).toBe("جمادى الآخرة ١٤٤٧");
    expect(stripHijriEraMarker("Rajab 24, 1448")).toBe("Rajab 24, 1448");
  });

  it("does not strip the letter ه from the middle of a word", () => {
    expect(stripHijriEraMarker("هذا 1448")).toBe("هذا 1448");
  });
});

describe("formatHijriDate", () => {
  it("returns a Hijri date with no duplicated marker when Intl supports the calendar", () => {
    const ar = formatHijriDate(SAMPLE_DATE, "ar");
    const en = formatHijriDate(SAMPLE_DATE, "en");
    expect(ar).toContain("1448");
    expect(ar).toContain("رجب");
    expect(ar).not.toMatch(/هـ|ه$/);
    expect(en).toContain("1448");
    expect(en).not.toMatch(/AH$/);
  });

  it("never shows Gregorian text as Hijri when the engine ignores the calendar", () => {
    // Some engines accept the option but resolve to Gregorian anyway.
    const gregorianOnly = () => ({
      format: () => "2 January 2027",
      resolvedOptions: () => ({ calendar: "gregory" }),
    });
    expect(formatHijriDate(SAMPLE_DATE, "en", gregorianOnly)).toBe("");
  });

  it("returns an empty string when no calendar can be created", () => {
    const throwing = () => {
      throw new RangeError("Invalid calendar");
    };
    expect(formatHijriDate(SAMPLE_DATE, "ar", throwing)).toBe("");
  });

  it("uses the second calendar name when the first one is unsupported", () => {
    const tried: string[] = [];
    const onlyPlainIslamic = (_locale: string, options: Intl.DateTimeFormatOptions) => {
      tried.push(String(options.calendar));
      if (options.calendar === "islamic-umalqura") throw new RangeError("unsupported");
      return {
        format: () => "24 رجب 1448 هـ",
        resolvedOptions: () => ({ calendar: "islamic" }),
      };
    };
    expect(formatHijriDate(SAMPLE_DATE, "ar", onlyPlainIslamic)).toBe("24 رجب 1448");
    expect(tried).toEqual(["islamic-umalqura", "islamic"]);
  });
});
