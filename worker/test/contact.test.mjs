import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import worker, { ContactLedger } from "../src/index.js";

const origin = "https://gy-hou.github.io";
const form = () => ({ requestId: crypto.randomUUID(), message: "  Project idea\nNext step.  ", turnstileToken: "mock-challenge" });

function fixture(t, settings = {}, db = new DatabaseSync(":memory:")) {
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
    clock: Date.parse("2026-12-04T01:00:00Z"),
    send: () => Response.json({ id: "mock-provider-id" }),
    verify: () => Response.json({ success: true, hostname: "gy-hou.github.io", action: "contact" }),
    restart: () => {
      ledger = new ContactLedger({ storage }, env);
    },
    post(body, overrides = {}) {
      const h = { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1", ...overrides };
      return worker.fetch(new Request("https://worker.example/contact", { method: "POST", headers: h, body: JSON.stringify(body) }), env);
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
    throw new Error("Unexpected network request during offline test");
  });
  t.after(() => db.close());
  return api;
}

async function expectError(response, status, code) {
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { error: code });
}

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
