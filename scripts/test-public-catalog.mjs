import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  auditPublicHtml, repositoryRoot, validateCatalogCopies,
  validatePublicCatalog, verifyPublicFiles,
} from "./public-catalog-policy.mjs";

const sample = JSON.parse(readFileSync(join(repositoryRoot, "data/catalogo-publico.json"), "utf8"));
const copy = (value) => structuredClone(value);

test("public catalog and Next.js copy match and remain public-only", () => {
  assert.equal(verifyPublicFiles().themes, 6);
  assert.equal(validateCatalogCopies(sample, copy(sample)), true);
});

test("reject duplicate thematic IDs or tracks", () => {
  const badId = copy(sample);
  badId.items[1].id = badId.items[0].id;
  assert.throws(() => validatePublicCatalog(badId), /Duplicate public entry id/);
  const badTrack = copy(sample);
  badTrack.items[1].track = badTrack.items[0].track;
  assert.throws(() => validatePublicCatalog(badTrack), /Duplicate public track/);
});

test("reject private fields, URLs and email addresses in public catalog", () => {
  const privateField = copy(sample);
  privateField.items[0].member_email = "private@example.test";
  assert.throws(() => validatePublicCatalog(privateField), /missing or unexpected fields/);
  const link = copy(sample);
  link.items[0].description = "Private attachment https://drive.google.com/example";
  assert.throws(() => validatePublicCatalog(link), /contains a link or address/);
  const email = copy(sample);
  email.items[0].description = "Person test@example.test";
  assert.throws(() => validatePublicCatalog(email), /contains a link or address/);
});

test("reject non-public status, unknown track, and catalog drift", () => {
  const badStatus = copy(sample);
  badStatus.publication_status = "internal";
  assert.throws(() => validatePublicCatalog(badStatus));
  const badTrack = copy(sample);
  badTrack.items[2].track = "07";
  assert.throws(() => validatePublicCatalog(badTrack), /Unknown public track/);
  const drift = copy(sample);
  drift.items[0].title = "Inconsistent title";
  assert.throws(() => validateCatalogCopies(sample, drift), /differs/);
});

test("block credential-like material in static public pages", () => {
  const html = "<!doctype html><html><body>Safe catalog</body></html>";
  assert.equal(auditPublicHtml("index.html", html), true);
  assert.throws(() => auditPublicHtml("index.html", html + " postgresql://testuser:secret@db.example.test/test"), /private data/);
  assert.throws(() => auditPublicHtml("acervo.html", html + " github_pat_abcdefghijklmnopqrstuvwxyz"), /private data/);
});
