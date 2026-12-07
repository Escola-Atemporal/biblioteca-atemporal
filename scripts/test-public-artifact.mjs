import assert from "node:assert/strict";
import test from "node:test";
import {
  copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { verifyPublicArtifact } from "./verify-public-artifact.mjs";
import { repositoryRoot } from "./public-catalog-policy.mjs";

const approved = [".nojekyll","index.html","acervo.html","data/catalogo-publico.json"];
function stage() {
  const root = mkdtempSync(join(tmpdir(), "biblioteca-pages-ci-"));
  mkdirSync(join(root, "data"));
  for (const file of approved) copyFileSync(join(repositoryRoot, file), join(root, file));
  return root;
}
function stagedTest(name, check) {
  test(name, () => {
    const folder = stage();
    try { check(folder); }
    finally { rmSync(folder, { recursive:true, force:true }); }
  });
}
stagedTest("exactly four allowlisted static files and six themes are publishable", (folder) => {
  const result = verifyPublicArtifact(folder);
  assert.deepEqual(result, {files: 4, publicThemes: 6, extraFiles: 0});
});
stagedTest("an accidental internal or private file blocks publication", (folder) => {
  writeFileSync(join(folder, "alunos.csv"), "member_email,internal_note\nsynthetic@example.test,secret\n");
  assert.throws(() => verifyPublicArtifact(folder), /allowlist/);
});
stagedTest("an extra directory with a fabricated credential is rejected before artifact upload", (folder) => {
  mkdirSync(join(folder, "private"));
  writeFileSync(join(folder, "private", ".env"), "DATABASE_URL=example-only");
  assert.throws(() => verifyPublicArtifact(folder), /directory/);
});
stagedTest("a staged HTML page altered after source review blocks publication", (folder) => {
  const name = join(folder, "acervo.html");
  writeFileSync(name, readFileSync(name, "utf8") + "\n<!-- changed after review -->");
  assert.throws(() => verifyPublicArtifact(folder), /differs/);
});
stagedTest("an altered public catalog blocks publication", (folder) => {
  const name = join(folder, "data/catalogo-publico.json");
  const data = JSON.parse(readFileSync(name, "utf8"));
  data.items[0].title = "Theme changed after validation";
  writeFileSync(name, JSON.stringify(data));
  assert.throws(() => verifyPublicArtifact(folder), /differs/);
});
stagedTest("a symlink disguised as an approved static artifact is forbidden", (folder) => {
  rmSync(join(folder, "index.html"));
  symlinkSync(join(repositoryRoot, "index.html"), join(folder, "index.html"));
  assert.throws(() => verifyPublicArtifact(folder), /symlink/);
});
stagedTest("missing an approved static file blocks publication", (folder) => {
  rmSync(join(folder, ".nojekyll"));
  assert.throws(() => verifyPublicArtifact(folder), /allowlist/);
});
