#!/usr/bin/env node
/**
 * Assembles the canonical 700-verse dataset into `corpus/gita-700.json` using:
 * - Sanskrit Devanagari, IAST transliteration, word-by-word meanings, and
 *   streaming MP3 recitation URLs from `gita/gita` (The Unlicense).
 * - Shri Purohit Swami's 1935 English translation (author_id 21; PD in India
 *   since 2001 & UK since 2011; US term ends Jan 2031).
 * - Our 43 existing curated `editorial` working drafts from `src/data/verses.ts`
 *   preserved alongside `purohit` for continuity.
 *
 * Chapter 13 note: `gita/gita` uses the 701-verse recension where 13.1 is
 * Arjuna's question (`prakṛtiṁ puruṣaṁ...`). Our app uses the standard
 * 700-verse recension (chapter 13 = 34 verses), so source verses 13.2..13.35
 * map to canonical 13.1..13.34 — and `audioUrl` points to the exact source
 * MP3 so the spoken chanting always matches the displayed Sanskrit.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = path.join(ROOT, 'corpus/gita-700.json');

const VERSES_URL = 'https://raw.githubusercontent.com/gita/gita/main/data/verse.json';
const TRANS_URL = 'https://raw.githubusercontent.com/gita/gita/main/data/translation.json';
const AUDIO_BASE = 'https://raw.githubusercontent.com/gita/gita/main/data/verse_recitation';

async function loadJson(localPath, url) {
  try {
    return JSON.parse(await readFile(localPath, 'utf8'));
  } catch {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
    return res.json();
  }
}

/** Extract existing `editorial` drafts from `src/data/verses.ts` via regex. */
async function loadEditorialDrafts() {
  const src = await readFile(path.join(ROOT, 'src/data/verses.ts'), 'utf8');
  const map = new Map();
  // Match rows: [ch, v, 'dev', 'iast', 'editorial'] (handles escaped quotes / multiline)
  const seedStart = src.indexOf('const SEED: SeedRow[] = [');
  if (seedStart < 0) return map;
  const seedBlock = src.slice(seedStart);
  const rowRe = /\[\s*(\d+)\s*,\s*(\d+)\s*,\s*'(?:\\.|[^'\\])*'\s*,\s*'(?:\\.|[^'\\])*'\s*,\s*'((?:\\.|[^'\\])*)'\s*,?\s*\]/g;
  let match;
  while ((match = rowRe.exec(seedBlock)) !== null) {
    const ch = Number(match[1]);
    const v = Number(match[2]);
    const text = match[3]
      .replace(/\\'/g, "'")
      .replace(/\\n/g, '\n')
      .replace(/\\\\/g, '\\')
      .trim();
    if (text) map.set(`${ch}.${v}`, text);
  }
  return map;
}

function cleanDevanagari(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[A-Za-z]/g, '')
    .trim();
}

function cleanIast(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[\u0900-\u097F]/g, '')
    .trim();
}

function cleanText(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const [rawVerses, rawTranslations, editorial] = await Promise.all([
    loadJson('/tmp/gita-verses.json', VERSES_URL),
    loadJson('/tmp/gita-translations.json', TRANS_URL),
    loadEditorialDrafts(),
  ]);

  const purohitById = new Map(
    rawTranslations
      .filter((t) => t.author_id === 21 && t.description)
      .map((t) => [t.verse_id, cleanText(t.description)])
  );

  const verses = [];
  for (const row of rawVerses) {
    const chapter = Number(row.chapter_number);
    const sourceVerse = Number(row.verse_number);
    // Drop interpolated 13.1 question to match the canonical 700-verse recension.
    if (chapter === 13 && sourceVerse === 1) continue;
    const verse = chapter === 13 ? sourceVerse - 1 : sourceVerse;

    const ref = `${chapter}.${verse}`;
    const translations = {};
    const draft = editorial.get(ref);
    if (draft) translations.editorial = draft;
    const purohit = purohitById.get(row.id);
    if (purohit) translations.purohit = purohit;

    const wordMeanings = cleanText(row.word_meanings);
    const audioUrl = `${AUDIO_BASE}/${chapter}/${sourceVerse}.mp3`;

    verses.push({
      chapter,
      verse,
      devanagari: cleanDevanagari(row.text),
      iast: cleanIast(row.transliteration),
      translations,
      ...(wordMeanings ? { wordMeanings } : {}),
      audioUrl,
    });
  }

  verses.sort((a, b) => a.chapter - b.chapter || a.verse - b.verse);
  await mkdir(path.dirname(OUT_FILE), { recursive: true });
  await writeFile(
    OUT_FILE,
    JSON.stringify(
      {
        source:
          'Sanskrit, IAST, word meanings & MP3 recitation from gita/gita (The Unlicense); English translation by Shri Purohit Swami (1935, PD in India/UK) + 43 curated working drafts',
        verses,
      },
      null,
      2
    ),
    'utf8'
  );
  console.log(`Wrote ${verses.length} verses (${editorial.size} editorial drafts preserved) → ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
