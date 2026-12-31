
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const xmlPath = new URL("../assets/quran/quran-uthmani.xml", import.meta.url);
const jsonPath = new URL("../assets/quran/quran.json", import.meta.url);

const xmlBuffer = readFileSync(xmlPath);
const xml = xmlBuffer.toString("utf8");
const data = JSON.parse(readFileSync(jsonPath, "utf8"));

const normalizedXmlBuffer = Buffer.from(
  xml.replace(/\r\n/g, "\n"),
  "utf8"
);

const sha256 = createHash("sha256")
  .update(normalizedXmlBuffer)
  .digest("hex");
const expectedSha256 =
  "8c5aeae20363a98f6963720d29fce040ca8b56a8e75f8b564c257fce7f6d0417";

assert.equal(sha256, expectedSha256, "Original Tanzil XML SHA-256 changed");
assert.equal(data.sourceSha256, expectedSha256, "JSON source checksum metadata mismatch");
assert.equal(data.source, "Tanzil Project");
assert.equal(data.edition, "Uthmani");
assert.equal(data.version, "1.1");

const decodeEntities = (value) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

const attribute = (tag, name) => {
  const match = tag.match(new RegExp(`\\b${name}="([^"]*)"`));
  return match ? decodeEntities(match[1]) : undefined;
};

const sourceSurahs = [];
const surahPattern = /<sura\b[^>]*>([\s\S]*?)<\/sura>/g;
let surahMatch;

while ((surahMatch = surahPattern.exec(xml))) {
  const openingTag = surahMatch[0].slice(
    0,
    surahMatch[0].indexOf(">") + 1
  );

  const surah = {
    number: Number(attribute(openingTag, "index")),
    name: attribute(openingTag, "name"),
    ayahs: [],
  };

  const ayahPattern = /<aya\b[^>]*\/>/g;
  let ayahMatch;

  while ((ayahMatch = ayahPattern.exec(surahMatch[1]))) {
    const tag = ayahMatch[0];

    const ayah = {
      number: Number(attribute(tag, "index")),
      text: attribute(tag, "text"),
    };

    const bismillah = attribute(tag, "bismillah");
    if (bismillah !== undefined) {
      ayah.bismillah = bismillah;
    }

    surah.ayahs.push(ayah);
  }

  sourceSurahs.push(surah);
}

assert.equal(sourceSurahs.length, 114, "Expected 114 surahs");
assert.equal(data.surahs.length, 114, "JSON must contain 114 surahs");

assert.equal(
  sourceSurahs.reduce((sum, surah) => sum + surah.ayahs.length, 0),
  6236,
  "Expected 6236 ayahs"
);

const seen = new Set();

for (let index = 0; index < sourceSurahs.length; index += 1) {
  const source = sourceSurahs[index];
  const bundled = data.surahs[index];
<<<<<<< HEAD

  assert.equal(
    source.number,
    index + 1,
    `Source surah order invalid at ${index + 1}`
  );

  assert.equal(
    bundled.number,
    source.number,
    `JSON surah number mismatch at ${index + 1}`
  );

  assert.equal(
    bundled.name,
    source.name,
    `JSON surah name mismatch at ${index + 1}`
  );

  assert.equal(
    bundled.ayahs.length,
    source.ayahs.length,
    `Ayah count mismatch in surah ${source.number}`
  );

=======
  assert.equal(source.number, index + 1, `Source surah order invalid at ${index + 1}`);
  assert.equal(bundled.number, source.number, `JSON surah number mismatch at ${index + 1}`);
  assert.equal(bundled.name, source.name, `JSON surah name mismatch at ${index + 1}`);
  assert.equal(bundled.ayahs.length, source.ayahs.length, `Ayah count mismatch in surah ${source.number}`);
>>>>>>> 8b5adc2ccf416d823a0a769cc8bcb1aa488c8c8c
  for (let ayahIndex = 0; ayahIndex < source.ayahs.length; ayahIndex += 1) {
    const original = source.ayahs[ayahIndex];
    const copy = bundled.ayahs[ayahIndex];
    const id = `${source.number}:${original.number}`;
<<<<<<< HEAD

    assert.equal(
      original.number,
      ayahIndex + 1,
      `Source ayah sequence invalid at ${id}`
    );

    assert.equal(copy.number, original.number, `JSON ayah number mismatch at ${id}`);
    assert.equal(copy.text, original.text, `Quran text changed during conversion at ${id}`);
    assert.equal(
      copy.bismillah,
      original.bismillah,
      `Bismillah metadata changed at ${id}`
    );

    assert.ok(copy.text.length > 0, `Empty ayah at ${id}`);
    assert.ok(!seen.has(id), `Duplicate ayah ID ${id}`);

=======
    assert.equal(original.number, ayahIndex + 1, `Source ayah sequence invalid at ${id}`);
    assert.equal(copy.number, original.number, `JSON ayah number mismatch at ${id}`);
    assert.equal(copy.text, original.text, `Quran text changed during conversion at ${id}`);
    assert.equal(copy.bismillah, original.bismillah, `Bismillah metadata changed at ${id}`);
    assert.ok(copy.text.length > 0, `Empty ayah at ${id}`);
    assert.ok(!seen.has(id), `Duplicate ayah ID ${id}`);
>>>>>>> 8b5adc2ccf416d823a0a769cc8bcb1aa488c8c8c
    seen.add(id);
  }
}

assert.equal(seen.size, 6236, "Expected 6236 unique (surah, ayah) identifiers");
<<<<<<< HEAD

console.log(
  `Quran dataset valid: 114 surahs, 6236 ayahs. SHA-256 ${sha256}`
);
=======
console.log(`Quran dataset valid: 114 surahs, 6236 ayahs. SHA-256 ${sha256}`);
>>>>>>> 8b5adc2ccf416d823a0a769cc8bcb1aa488c8c8c
