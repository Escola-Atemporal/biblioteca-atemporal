import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { validateTarget } from "./post-deploy-smoke.mjs";

const PROD = "https://biblioteca-atemporal-institucional.onrender.com";
const LOCAL = "http://127.0.0.1:3789";

test("only exact institutional HTTPS host is accepted without CI switches", () => {
  assert.deepEqual(validateTarget(PROD, {}), {base:PROD, synthetic:false});
  assert.deepEqual(validateTarget(PROD + "/", {}), {base:PROD, synthetic:false});
  for (const value of [
    "https://biblioteca-atemporal-web.onrender.com",
    "https://biblioteca-atemporal-institucional.onrender.com.evil.example",
    "http://biblioteca-atemporal-institucional.onrender.com",
    "https://admin@biblioteca-atemporal-institucional.onrender.com",
    "https://biblioteca-atemporal-institucional.onrender.com/admin",
    "https://biblioteca-atemporal-institucional.onrender.com/?token=foo",
    "https://biblioteca-atemporal-institucional.onrender.com/#frag",
    "https://biblioteca-atemporal-institucional.onrender.com:8443",
    "https://127.0.0.1:3789", LOCAL, "not-a-url", null,
  ]) {
    assert.throws(() => validateTarget(value, {}), undefined, String(value));
  }
});

test("disposable loopback can only be used in explicit CI with no DB/auth secrets", () => {
  assert.deepEqual(
    validateTarget(LOCAL,{CI:"true",POST_DEPLOY_SMOKE_DISPOSABLE:"true",AUTH_SECRET:"",DATABASE_URL:""}),
    {base:LOCAL, synthetic:true},
  );
  for (const extra of [
    {CI:"false"}, {POST_DEPLOY_SMOKE_DISPOSABLE:"false"},
    {DATABASE_URL:"postgresql://synthetic-only.local"}, {AUTH_SECRET:"synthetic"},
  ]) {
    const options={CI:"true",POST_DEPLOY_SMOKE_DISPOSABLE:"true",AUTH_SECRET:"",DATABASE_URL:"",...extra};
    assert.throws(() => validateTarget(LOCAL,options));
  }
  assert.throws(() => validateTarget("http://localhost:3789",
    {CI:"true",POST_DEPLOY_SMOKE_DISPOSABLE:"true"}));
});

test("manual post-deploy script contains no write-method or login submission", () => {
  const source = readFileSync(new URL("./post-deploy-smoke.mjs", import.meta.url),"utf8");
  assert.match(source, /method: "GET"/);
  assert.match(source, /redirect: "manual"/);
  assert.doesNotMatch(source, /method: "POST"|method: "PUT"|method: "DELETE"/);
  assert.doesNotMatch(source, /api\/auth\/callback|password:|Authorization:|Cookie:/);
  assert.match(source, /\/api\/health/);
  assert.match(source, /\/api\/private\/status/);
});
