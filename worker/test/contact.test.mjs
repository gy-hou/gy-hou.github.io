import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import worker, { ContactLedger } from "../src/contact-worker.js";
import combinedWorker from "../src/index.js";

const origin = "https://gy-hou.github.io";
const form = () => ({ requestId: crypto.randomUUID(), message: "  Project idea\nNext step.  ", turnstileToken: "mock-challenge" });
const scriptUrl = "https://script.google.com/macros/s/test_deployment-1/exec";
const google = { CONTACT_MAIL_WEBHOOK_URL: scriptUrl, CONTACT_MAIL_WEBHOOK_SECRET: "a7".repeat(32) };
const resultUrl = "https://script.googleusercontent.com/macros/echo?user_content_key=test";

function fixture(t, settings = {}, entry = worker) {
  const db = new DatabaseSync(":memory:");
  const env = {
    CONTACT_FROM: "form@example.test",
    CONTACT_TO: "private@example.test",
    CONTACT_HASH_KEY: "test-only-key",
    RESEND_API_KEY: "mock",
    TURNSTILE_SECRET_KEY: "mock",
    ...settings,
  };
  // Run real SQL and transaction boundaries; replace only the Workers adapter and external services.
  const sql = {
    exec(query, ...params) {
      if (query.includes("CREATE TABLE")) {
        db.exec(query);
        return;
      }
      const stmt = db.prepare(query);
      if (!stmt.columns().length) return { rowsWritten: stmt.run(...params).changes };
      const rows = stmt.all(...params);
      return {
        one: () => {
          assert.equal(rows.length, 1);
          return rows[0];
        },
        toArray: () => rows,
      };
    },
  };
  const storage = {
    sql,
    transactionSync(fn) {
      db.exec("BEGIN");
      try {
        const result = fn();
        db.exec("COMMIT");
        return result;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  let ledger = new ContactLedger({ storage }, env);
  env.CONTACT_LEDGER = {
    idFromName: (n) => n,
    get: () => ({ fetch: (...args) => ledger.fetch(new Request(...args)) }),
  };
  const api = {
    mails: [],
    checks: [],
    googleCalls: [],
    googleResponse: () => Response.json({ accepted: true }),
    clock: Date.parse("2026-12-04T01:00:00Z"),
    send: () => Response.json({ id: "mock-provider-id" }),
    verify: () => Response.json({ success: true, hostname: "gy-hou.github.io", action: "contact" }),
    restart: () => {
      ledger = new ContactLedger({ storage }, env);
    },
    post(body, overrides = {}) {
      const h = { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1", ...overrides };
      return entry.fetch(new Request("https://worker.example/contact", { method: "POST", headers: h, body: JSON.stringify(body) }), env);
    },
  };
  t.mock.method(Date, "now", () => api.clock);
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      api.checks.push(Object.fromEntries(init.body));
      return api.verify();
    }
    if (url === "https://api.resend.com/emails") {
      api.mails.push({ headers: init.headers, body: JSON.parse(init.body) });
      return api.send();
    }
    if (url === scriptUrl || url === resultUrl) {
      api.googleCalls.push({ url, ...init });
      return api.googleResponse(url);
    }
    throw new Error("Unexpected network request during offline test");
  });
  t.after(() => db.close());
  return api;
}

async function expectError(response, status, code) {
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { error: code });
}

test("the standalone Worker serves only /contact and supports its browser preflight", async () => {
  const headers = { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Content-Type" };
  const request = (path, method) => new Request("https://contact.example" + path, { method, headers });
  const preflight = await worker.fetch(request("/contact", "OPTIONS"), {});
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(preflight.headers.get("Access-Control-Allow-Methods"), "POST, OPTIONS");
  assert.equal(preflight.headers.get("Access-Control-Allow-Headers"), "Content-Type");
  assert.equal(preflight.headers.get("Vary"), "Origin");
  await expectError(await worker.fetch(request("/contact", "GET"), {}), 405, "POST only");
  await expectError(await worker.fetch(request("/", "POST"), {}), 404, "Not found");
  await expectError(await worker.fetch(request("/chat", "OPTIONS"), {}), 404, "Not found");
});

test("the original combined Worker keeps its existing contact and chat routes", async (t) => {
  const api = fixture(t, {}, combinedWorker);
  assert.deepEqual(await (await api.post(form())).json(), { accepted: true });
  assert.equal(api.mails.length, 1);
  const incompleteChat = new Request("https://chat.example/", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [] }),
  });
  await expectError(await combinedWorker.fetch(incompleteChat, {}), 400, "messages must end with a visitor message");
});

test("Apps Script receives the signed fixed-recipient message and returns its receipt by GET", async (t) => {
  const api = fixture(t, { ...google, CONTACT_FROM: undefined, RESEND_API_KEY: undefined });
  api.googleResponse = (url) => (url === scriptUrl ? Response.redirect(resultUrl, 302) : Response.json({ accepted: true }));
  const data = { ...form(), name: "访客", replyEmail: "visitor@example.test", message: " 你好\nProject idea 💡 " };
  assert.deepEqual(await (await api.post(data)).json(), { accepted: true });
  assert.equal(api.googleCalls.length, 2);
  const [post, get] = api.googleCalls;
  const payload = JSON.stringify({
    id: data.requestId,
    name: data.name,
    replyEmail: data.replyEmail,
    message: data.message,
    to: "private@example.test",
  });
  const timestamp = Math.floor(api.clock / 1000);
  const signature = createHmac("sha256", google.CONTACT_MAIL_WEBHOOK_SECRET)
    .update(timestamp + "\n" + payload)
    .digest("hex");
  assert.deepEqual(JSON.parse(post.body), { timestamp, payload, signature });
  assert.equal(post.method, "POST");
  assert.equal(post.redirect, "manual");
  assert.deepEqual(post.headers, { "Content-Type": "application/json" });
  assert.equal(get.url, resultUrl);
  assert.equal(get.method, "GET");
  assert.equal(get.redirect, "manual");
  assert.equal(get.body, undefined);
  assert.equal(get.headers, undefined);
  api.restart();
  assert.equal((await api.post(data)).status, 200);
  assert.equal(api.googleCalls.length, 2);
  assert.equal(api.mails.length, 0);
});

test("Google rejection requires an explicit receipt; incomplete replies retry the same message ID", async (t) => {
  const api = fixture(t, { ...google, CONTACT_GLOBAL_DAILY_LIMIT: "1" });
  api.googleResponse = () => Response.json({ accepted: false, rejected: true });
  await expectError(await api.post(form()), 503, "unavailable");
  const draft = form();
  for (const response of [
    Response.json({ accepted: false }),
    Response.json({ id: "resend-style acknowledgement" }),
    Response.json({ accepted: true, rejected: true }),
    Response.json({ accepted: true }, { status: 503 }),
    Response.redirect("https://other.example/test", 302),
    new Response("Login required", { status: 403 }),
  ]) {
    api.googleResponse = () => response;
    await expectError(await api.post(draft), 503, "delivery_uncertain");
    await expectError(await api.post(form()), 429, "rate_limited");
    api.clock += 1500;
  }
  api.googleResponse = () => Response.json({ accepted: true });
  assert.equal((await api.post(draft)).status, 200);
  const retries = api.googleCalls.slice(1).map((call) => JSON.parse(call.body));
  assert.equal(new Set(retries.map((r) => r.payload)).size, 1);
  assert.equal(JSON.parse(retries[0].payload).id, draft.requestId);
  assert.notEqual(retries[0].signature, retries.at(-1).signature);
  assert.equal(api.mails.length, 0);
});

test("incomplete or malformed Google configuration cannot fall back to a configured Resend key", async (t) => {
  const settings = [
    { ...google, CONTACT_MAIL_WEBHOOK_SECRET: undefined },
    { ...google, CONTACT_MAIL_WEBHOOK_SECRET: "x".repeat(64) },
    { ...google, CONTACT_MAIL_WEBHOOK_URL: "" },
    { ...google, CONTACT_MAIL_WEBHOOK_URL: scriptUrl.replace("/exec", "/dev") },
    { ...google, CONTACT_MAIL_WEBHOOK_URL: scriptUrl.replace("script.google.com", "example.test") },
  ];
  for (const [i, config] of settings.entries()) {
    await t.test("configuration " + (i + 1), async (subtest) => {
      const api = fixture(subtest, config);
      await expectError(await api.post(form()), 503, "unavailable");
      assert.equal(api.checks.length + api.mails.length + api.googleCalls.length, 0);
    });
  }
});

test("uses only fixed server addresses, retains visitor text, verifies Cloudflare IP and sends independently of chat", async (t) => {
  const api = fixture(t),
    data = { ...form(), name: "Visitor", replyEmail: "visitor+lab@example.test" };
  const accepted = await api.post(data, { "X-Forwarded-For": "203.0.113.2" });
  assert.deepEqual(await accepted.json(), { accepted: true });
  assert.equal(accepted.headers.get("access-control-allow-origin"), origin);
  assert.deepEqual(api.checks[0], { secret: "mock", response: "mock-challenge", remoteip: "192.0.2.1" });
  assert.deepEqual(api.mails[0].body, {
    from: "form@example.test",
    to: ["private@example.test"],
    subject: "A message from the academic homepage",
    reply_to: data.replyEmail,
    text: "Message from the homepage\nName: Visitor\n\n" + data.message,
  });
  assert.equal(api.mails[0].headers["Idempotency-Key"], "contact/" + data.requestId);
  api.restart();
  assert.deepEqual(await (await api.post(data)).json(), { accepted: true });
  await expectError(await api.post({ ...data, message: "Different" }), 409, "request_conflict");
  assert.equal(api.mails.length, 1);
});

test("rejects unsupported fields, invalid input, body overflow and missing keys before sending", async (t) => {
  const api = fixture(t);
  for (const fields of [
    { to: "other@example.test" },
    { from: "x@example.test" },
    { ip: "8.8.8.8" },
    { messages: [] },
    { name: "a\nb" },
    { replyEmail: "one@example.test,two@example.test" },
    { message: "  " },
    { message: "a".repeat(4001) },
    { requestId: "invalid" },
  ]) {
    await expectError(await api.post({ ...form(), ...fields }), 400, "invalid_fields");
  }
  await expectError(await api.post({ ...form(), message: "x".repeat(30_000) }, { "Content-Length": "1" }), 413, "invalid_fields");
  await expectError(await api.post(form(), { "CF-Connecting-IP": "", "X-Forwarded-For": "192.0.2.1" }), 503, "unavailable");
  assert.equal(api.checks.length, 0);
  assert.equal(api.mails.length, 0);
});

test("fails closed on missing configuration, wrong origin, incomplete challenge proof or a verification outage", async (t) => {
  const api = fixture(t);
  assert.equal((await api.post(form(), { Origin: "https://elsewhere.example" })).status, 403);
  for (const partial of [{ success: false }, { hostname: "elsewhere.example" }, { action: "other" }]) {
    api.verify = () => Response.json({ success: true, hostname: "gy-hou.github.io", action: "contact", ...partial });
    await expectError(await api.post(form()), 403, "verification_failed");
  }
  api.verify = () => {
    throw Error("simulated offline");
  };
  await expectError(await api.post(form()), 503, "unavailable");
  const request = new Request("https://worker.example/contact", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1" },
    body: JSON.stringify(form()),
  });
  await expectError(await worker.fetch(request, {}), 503, "unavailable");
  assert.equal(api.mails.length, 0);
});

test("concurrent duplicate and global reservations remain atomic during provider IO", async (t) => {
  const api = fixture(t, { CONTACT_GLOBAL_DAILY_LIMIT: "1" }),
    data = form();
  let complete, entered;
  const started = new Promise((resolve) => {
    entered = resolve;
  });
  api.send = () => {
    entered();
    return new Promise((resolve) => {
      complete = resolve;
    });
  };
  const pending = api.post(data);
  await started;
  await expectError(await api.post(data), 503, "delivery_uncertain");
  await expectError(await api.post(form(), { "CF-Connecting-IP": "192.0.2.2" }), 429, "rate_limited");
  complete(Response.json({ id: "mock" }));
  assert.equal((await pending).status, 200);
  assert.equal(api.mails.length, 1);
});

test("Sydney calendar quotas and per-IP cooldown survive restarts", async (t) => {
  const api = fixture(t, { CONTACT_IP_DAILY_LIMIT: "2", CONTACT_GLOBAL_DAILY_LIMIT: "3" });
  api.clock = Date.parse("2026-12-05T12:50:00Z");
  assert.equal((await api.post(form())).status, 200);
  await expectError(await api.post(form()), 429, "rate_limited");
  api.clock += 60_000;
  assert.equal((await api.post(form())).status, 200);
  api.restart();
  api.clock += 61_000;
  await expectError(await api.post(form()), 429, "rate_limited");
  assert.equal((await api.post(form(), { "CF-Connecting-IP": "192.0.2.2" })).status, 200);
  await expectError(await api.post(form(), { "CF-Connecting-IP": "192.0.2.3" }), 429, "rate_limited");
  api.clock = Date.parse("2026-12-05T13:00:00Z");
  assert.equal((await api.post(form())).status, 200);
});

test("a definite rejection releases its slot, an uncertain outcome retries the identical provider operation", async (t) => {
  const api = fixture(t, { CONTACT_GLOBAL_DAILY_LIMIT: "1" }),
    data = form();
  api.send = () => new Response(null, { status: 422 });
  await expectError(await api.post(form()), 503, "unavailable");
  api.send = () => {
    throw Error("response lost");
  };
  await expectError(await api.post(data), 503, "delivery_uncertain");
  await expectError(await api.post(form(), { "CF-Connecting-IP": "192.0.2.2" }), 429, "rate_limited");
  api.restart();
  api.send = () => Response.json({ id: "same-operation" });
  assert.equal((await api.post({ ...data, turnstileToken: "fresh-token" })).status, 200);
  assert.deepEqual(api.mails[1], api.mails[2]);
  assert.equal((await api.post(data)).status, 200);
  assert.equal(api.mails.length, 3);
});

test("ambiguous or missing provider acknowledgement stays reserved and cannot be resent past the provider deduplication window", async (t) => {
  const api = fixture(t),
    data = form();
  api.send = () => Response.json({});
  await expectError(await api.post(data), 503, "delivery_uncertain");
  api.clock += 24 * 3600_000;
  api.restart();
  await expectError(await api.post(data), 409, "retry_expired");
  assert.equal(api.mails.length, 1);
});
