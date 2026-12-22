// The Strangest Gift Tag Under the Christmas Tree
// ------------------------------------------------
// A make.fun program/v1 entry: it writes exactly one fictional
// Christmas gift tag to entry.txt and nothing else.
//
// Design notes (why this tag):
//   * It is formatted like a real handwritten tag, opening with
//     "To: Grandma", so it reads as a gift tag at a glance rather
//     than as a joke setup.
//   * The gift itself is ordinary and faintly embarrassing -- a
//     pair of dentures -- which makes the tag instantly concrete.
//   * The middle carries the specific, surprising detail: the
//     dentures were found inside the Thanksgiving turkey. That
//     one image rewrites the whole family holiday retroactively.
//   * "We said nothing." is the quiet twist: the whole family
//     knew, carved around the secret, and kept it for a month.
//   * "We love you." lands the warmth before the seasonal sign-off,
//     so the tag is affectionate rather than merely gross.
//   * It avoids the recycled Santa, coal, and naughty-list jokes
//     and needs no context beyond itself.
//
// The program is fully deterministic: no network, no clock, no randomness
// input, and no dependencies beyond the Node 22 standard library.
// It assembles the tag from its clauses, validates it against the
// competition gate (1 to 120 characters, single line, not blank,
// no padding), writes the exact bytes with no trailing newline,
// then re-reads the file to verify what landed on disk.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The clauses of the tag, in reading order. Keeping them separate
// makes the joke's beats explicit: addressee, gift, discovery,
// the family's silence, the warmth, and the sign-off.
const CLAUSES: readonly string[] = [
  "To: Grandma",
  "your dentures, found inside the Thanksgiving turkey.",
  "We said nothing.",
  "We love you.",
  "Merry Christmas.",
];

// The separator between the addressee and the gift description is
// an em dash, the way someone would actually scrawl a tag; the
// remaining clauses are joined with single spaces.
const ADDRESS_SEPARATOR = " — ";
const CLAUSE_SEPARATOR = " ";

// Competition gate limits, from the published rules: the entry
// text must be UTF-8, between 1 and 120 characters inclusive,
// and not only white space.
const MIN_CHARACTERS = 1;
const MAX_CHARACTERS = 120;

/**
 * Assemble the gift tag text from its clauses.
 *
 * The first clause is the addressee line; it is joined to the
 * gift description with an em dash. Every later clause follows
 * after a single space, so the result is one clean line with no
 * doubled spaces and no leading or trailing padding.
 */
function assembleTag(clauses: readonly string[]): string {
  if (clauses.length < 2) {
    throw new Error("a gift tag needs an addressee and a message");
  }
  const [addressee, gift, ...rest] = clauses;
  const opening = `${addressee}${ADDRESS_SEPARATOR}${gift}`;
  return [opening, ...rest].join(CLAUSE_SEPARATOR);
}

/**
 * Count characters the way the gate does: by Unicode code point,
 * so the em dash counts once and any astral character would too.
 */
function countCharacters(text: string): number {
  return [...text].length;
}

/**
 * Validate the assembled tag against the gate before writing.
 * Throws with a precise reason if anything is off, so a broken
 * edit fails loudly here instead of silently scoring zero.
 */
function validateTag(text: string): void {
  const characters = countCharacters(text);
  if (characters < MIN_CHARACTERS) {
    throw new Error(`tag is empty (${characters} characters)`);
  }
  if (characters > MAX_CHARACTERS) {
    throw new Error(
      `tag is ${characters} characters, over the ${MAX_CHARACTERS} limit`,
    );
  }
  if (text.trim() !== text) {
    throw new Error("tag has leading or trailing padding");
  }
  if (text.trim().length === 0) {
    throw new Error("tag is only white space");
  }
  if (/[\r\n]/.test(text)) {
    throw new Error("tag must be a single line");
  }
  if (/ {2,}/.test(text)) {
    throw new Error("tag contains doubled spaces");
  }
}

/**
 * Resolve where entry.txt belongs. The harness sets
 * MAKEFUN_OUTPUT_DIR; when it is unset (local runs outside the
 * sandbox), fall back to /output, the harness's own convention.
 */
function outputDirectory(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim() !== "") {
    return fromEnv;
  }
  return "/output";
}

/**
 * Write the tag exactly as judged: UTF-8 bytes, no trailing
 * newline, so the file content is byte-for-byte the tag text.
 * The directory is created if it does not exist yet.
 */
function writeEntry(directory: string, text: string): string {
  mkdirSync(directory, { recursive: true });
  const path = join(directory, "entry.txt");
  writeFileSync(path, text, "utf8");
  return path;
}

/**
 * Re-read the written file and confirm it matches the intended
 * text exactly, byte for byte, with no newline snuck in at the
 * end by an editor, a formatter, or a careless refactor.
 */
function verifyEntry(path: string, expected: string): void {
  const actual = readFileSync(path, "utf8");
  if (actual !== expected) {
    throw new Error(
      `entry.txt mismatch: wrote ${JSON.stringify(expected)}, ` +
        `read back ${JSON.stringify(actual)}`,
    );
  }
  if (actual.endsWith("\n") || actual.endsWith("\r")) {
    throw new Error("entry.txt must not end with a newline");
  }
}

// Main flow: assemble, validate, write, verify, then echo the tag
// (with a newline, for the terminal only) so a human running the
// program sees exactly what the judge will read.
function main(): void {
  const tag = assembleTag(CLAUSES);
  validateTag(tag);
  const path = writeEntry(outputDirectory(), tag);
  verifyEntry(path, tag);
  process.stdout.write(`${tag}\n`);
}

main();
