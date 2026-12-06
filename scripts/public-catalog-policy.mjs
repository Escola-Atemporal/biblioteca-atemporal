/**
 * Public-only catalog contract. No database, user records, or credentials are read.
 * This validates the exact payloads permitted in the GitHub Pages demonstration.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_TRACKS = new Set(["01", "02", "03", "04", "05", "06"]);
const ROOT_KEYS = ["items", "publication_status", "rights_notice", "version"];
const ITEM_KEYS = ["description", "id", "status", "tags", "title", "track", "type"];

function keysAreExact(value, permitted, label) {
  assert.ok(value && typeof value === "object" && !Array.isArray(value), label + " must be an object");
  assert.deepEqual(Object.keys(value).sort(), permitted, label + " has missing or unexpected fields");
}
function publicText(value, label, maxLength) {
  assert.equal(typeof value, "string", label + " must be text");
  assert.ok(value.trim().length > 0 && value.length <= maxLength, label + " has invalid length");
  assert.ok(!/[\u0000-\u001f]/.test(value), label + " contains control characters");
  // Emails, tokens and hyperlinks do not belong inside public thematic summaries.
  assert.ok(!/https?:\/\/|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(value), label + " contains a link or address");
}

export function validatePublicCatalog(catalog) {
  keysAreExact(catalog, ROOT_KEYS, "Catalog");
  assert.match(catalog.version, /^\d+\.\d+\.\d+$/);
  assert.equal(catalog.publication_status, "public_demo");
  publicText(catalog.rights_notice, "rights_notice", 400);
  assert.ok(Array.isArray(catalog.items), "items must be an array");
  assert.equal(catalog.items.length, 6, "The public demonstration has exactly six thematic entries");
  const seenIds = new Set();
  const seenTracks = new Set();
  for (const item of catalog.items) {
    keysAreExact(item, ITEM_KEYS, "Public entry");
    assert.match(item.id, /^tema-[a-z0-9-]{3,48}$/);
    assert.ok(!seenIds.has(item.id), "Duplicate public entry id");
    seenIds.add(item.id);
    assert.equal(item.type, "tema", "Only public thematic descriptions may appear here");
    assert.equal(item.status, "orientacao", "Only approved public orientation statuses may appear here");
    assert.ok(PUBLIC_TRACKS.has(item.track), "Unknown public track");
    assert.ok(!seenTracks.has(item.track), "Duplicate public track");
    seenTracks.add(item.track);
    publicText(item.title, "title", 120);
    publicText(item.description, "description", 550);
    assert.ok(Array.isArray(item.tags) && item.tags.length >= 1 && item.tags.length <= 10);
    for (const tag of item.tags) publicText(tag, "tag", 65);
  }
  assert.equal(seenTracks.size, PUBLIC_TRACKS.size, "A public theme must exist for each of the six tracks");
  return true;
}

export function validateCatalogCopies(site, app) {
  validatePublicCatalog(site);
  validatePublicCatalog(app);
  assert.deepEqual(site, app, "Public demo catalog differs between GitHub Pages and Next.js");
  return true;
}

const PUBLIC_SECRET_PATTERNS = [
  /-----BEGIN (?:OPENSSH|RSA|EC|DSA)?\s*PRIVATE KEY-----/,
  /\b(?:github_pat_|ghp_|gho_|ghu_)[A-Za-z0-9_-]{14,}/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}/,
  /postgres(?:ql)?:\/\/[^\s"'<>]+/i,
  /(?:drive\.google\.com\/(?:drive\/folders|file\/d)|docs\.google\.com\/document\/d)\/[A-Za-z0-9_-]{15,}/i,
];

export function auditPublicHtml(filename, source) {
  assert.match(source, /<!doctype html>/i, filename + " is not an HTML document");
  for (const pattern of PUBLIC_SECRET_PATTERNS) {
    assert.ok(!pattern.test(source), filename + " contains prohibited private data or a credential-like string");
  }
  return true;
}

export function verifyPublicFiles(root = repositoryRoot) {
  const site = JSON.parse(readFileSync(join(root, "data/catalogo-publico.json"), "utf8"));
  const app = JSON.parse(readFileSync(join(root, "vercel-app/data/catalogo-publico.json"), "utf8"));
  validateCatalogCopies(site, app);
  for (const filename of ["index.html", "acervo.html"]) {
    auditPublicHtml(filename, readFileSync(join(root, filename), "utf8"));
  }
  return { themes: site.items.length, htmlPages: 2 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { themes, htmlPages } = verifyPublicFiles();
  process.stdout.write("OK: public demo boundaries verified (" + themes + " themes, " + htmlPages + " HTML pages).\n");
}
