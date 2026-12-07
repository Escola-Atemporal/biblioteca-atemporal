/**
 * Validate the exact GitHub Pages _site package immediately before upload.
 * Source checks alone do not prove that the publishable artifact is safe.
 * This program performs no network requests or deployments.
 */
import assert from "node:assert/strict";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  auditPublicHtml, repositoryRoot, validateCatalogCopies, verifyPublicFiles,
} from "./public-catalog-policy.mjs";

const PERMITTED_FILES = Object.freeze([
  ".nojekyll", "index.html", "acervo.html", "data/catalogo-publico.json",
]);
const PERMITTED_DIRECTORIES = new Set(["data"]);

function inventory(root) {
  const files = [];
  const visit = (relativeDirectory) => {
    const full = resolve(root, relativeDirectory);
    for (const entry of readdirSync(full, { withFileTypes: true })) {
      const path = relativeDirectory ? relativeDirectory + "/" + entry.name : entry.name;
      const item = lstatSync(resolve(root, path));
      assert.ok(!item.isSymbolicLink(), "Public artifact contains a symlink");
      if (item.isDirectory()) {
        assert.ok(PERMITTED_DIRECTORIES.has(path), "Unapproved public artifact directory");
        visit(path);
      } else {
        assert.ok(item.isFile(), "Public artifact contains a non-regular file");
        files.push(path);
      }
    }
  };
  visit("");
  return files.sort();
}

export function verifyPublicArtifact(root, sourceRoot = repositoryRoot) {
  const stage = resolve(root);
  const src = resolve(sourceRoot);
  assert.ok(lstatSync(stage).isDirectory(), "Public artifact stage is not a directory");
  const found = inventory(stage);
  assert.deepEqual(found, [...PERMITTED_FILES].sort(),
    "Static publication artifact differs from the public allowlist");

  verifyPublicFiles(src);
  for (const file of PERMITTED_FILES) {
    const staged = readFileSync(join(stage, file));
    const source = readFileSync(join(src, file));
    assert.ok(staged.equals(source), "Staged artifact differs from approved source: " + file);
  }
  for (const filename of ["index.html", "acervo.html"]) {
    auditPublicHtml(filename, readFileSync(join(stage, filename), "utf8"));
  }
  const stagedCatalog = JSON.parse(readFileSync(join(stage, "data/catalogo-publico.json"), "utf8"));
  const appCatalog = JSON.parse(readFileSync(join(src, "vercel-app/data/catalogo-publico.json"), "utf8"));
  validateCatalogCopies(stagedCatalog, appCatalog);
  return { files: found.length, publicThemes: stagedCatalog.items.length, extraFiles: 0 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv[2];
  if (!target) throw new Error("Supply the staging directory as the first argument");
  const report = verifyPublicArtifact(target);
  process.stdout.write("OK: " + report.files + " allowlisted publication files, " +
    report.publicThemes + " public themes; no extras.\n");
}
