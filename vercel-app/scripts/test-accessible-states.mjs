import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("global layout loads accessibility styles last", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /import "\.\/accessibility-states\.css"/);
  const styles = read("app/accessibility-states.css");
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
});

test("error boundary supports retry without exposing exception details", () => {
  const source = read("app/error.tsx");
  assert.match(source, /"use client"/);
  assert.match(source, /onClick=\{\(\) => reset\(\)\}/);
  assert.doesNotMatch(source, /\{error\.message\}|\{error\.stack\}/);
  assert.match(source, /role="alert"/);
});

test("not found and loading states provide meaningful recovery", () => {
  assert.match(read("app/not-found.tsx"), /href="\/"/);
  assert.match(read("app/not-found.tsx"), /href="\/entrar"/);
  assert.match(read("app/loading.tsx"), /role="status"/);
  assert.match(read("app/loading.tsx"), /aria-live="polite"/);
});
