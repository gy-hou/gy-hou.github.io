const MAX_BYTES = 24 * 1024;
const PROVIDER_RETRY_MS = 23 * 60 * 60 * 1000;
const LEASE_MS = 30_000;
const sydneyDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" });
const fieldNames = new Set(["name", "replyEmail", "message", "requestId", "turnstileToken"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const mailbox = /^[A-Z0-9_+'%=-]+(?:\.[A-Z0-9_+'%=-]+)*@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i;
const appsScriptExec = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;

function mailConfigured(env) {
  if (!mailbox.test(env.CONTACT_TO || "")) return false;
  if (env.CONTACT_MAIL_WEBHOOK_URL !== undefined || env.CONTACT_MAIL_WEBHOOK_SECRET !== undefined) {
    return appsScriptExec.test(env.CONTACT_MAIL_WEBHOOK_URL || "") && /^[0-9a-f]{64}$/i.test(env.CONTACT_MAIL_WEBHOOK_SECRET || "");
  }
  return Boolean(env.RESEND_API_KEY) && mailbox.test(env.CONTACT_FROM || "") && env.CONTACT_FROM.toLowerCase() !== env.CONTACT_TO.toLowerCase();
}

function reply(status, error) {
  return Response.json(error ? { error } : { accepted: true }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readFields(request) {
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415, "invalid_fields");
  if (Number(request.headers.get("Content-Length")) > MAX_BYTES) return reply(413, "invalid_fields");
  if (!request.body) return reply(400, "invalid_fields");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) {
        void reader.cancel().catch(() => {});
        return reply(413, "invalid_fields");
      }
      text += decoder.decode(value, { stream: true });
    }
    const input = JSON.parse(text + decoder.decode());
    if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((k) => !fieldNames.has(k))) {
      return reply(400, "invalid_fields");
    }
    const { name = "", replyEmail = "", message, requestId, turnstileToken } = input;
    if (
      typeof name !== "string" ||
      name.length > 100 ||
      /[\x00-\x1f\x7f]/.test(name) ||
      typeof replyEmail !== "string" ||
      replyEmail.length > 254 ||
      (replyEmail !== "" && !mailbox.test(replyEmail)) ||
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 4000 ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(message) ||
      typeof requestId !== "string" ||
      !uuid.test(requestId) ||
      typeof turnstileToken !== "string" ||
      !turnstileToken.trim() ||
      turnstileToken.length > 2048
    )
      return reply(400, "invalid_fields");
    return { name: name.trim(), replyEmail, message, requestId: requestId.toLowerCase(), turnstileToken };
  } catch {
    return reply(400, "invalid_fields");
  } finally {
    reader.releaseLock();
  }
}

async function verifyToken(token, ip, hostname, secret) {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) return reply(503, "unavailable");
  const result = await response.json();
  if (result.success !== true || result.hostname !== hostname || result.action !== "contact") return reply(403, "verification_failed");
  return null;
}

async function contactTags(env, ip, fields) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.CONTACT_HASH_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const tag = async (fields) => {
    const bytes = await crypto.subtle.sign("HMAC", key, encoder.encode(JSON.stringify(fields)));
    return btoa(String.fromCharCode(...new Uint8Array(bytes)));
  };
  const sender = env.CONTACT_MAIL_WEBHOOK_URL || env.CONTACT_FROM;
  return Promise.all([tag(["ip", ip]), tag(["mail", sender, env.CONTACT_TO, fields.name, fields.replyEmail, fields.message])]);
}

export async function contact(request, env, hostname) {
  const fields = await readFields(request);
  if (fields instanceof Response) return fields;
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip || ip.length > 45 || !/^[0-9a-f:.]+$/i.test(ip)) return reply(503, "unavailable");
  if (!env.CONTACT_LEDGER || !env.TURNSTILE_SECRET_KEY || !env.CONTACT_HASH_KEY || !mailConfigured(env)) return reply(503, "unavailable");
  const verificationError = await verifyToken(fields.turnstileToken, ip, hostname, env.TURNSTILE_SECRET_KEY);
  if (verificationError) return verificationError;
  const [ipTag, payloadTag] = await contactTags(env, ip, fields);
  const ledger = env.CONTACT_LEDGER.get(env.CONTACT_LEDGER.idFromName("all-contact-messages"));
  return ledger.fetch("https://ledger.internal/submit", {
    method: "POST",
    body: JSON.stringify({ ipTag, payloadTag, id: fields.requestId, name: fields.name, replyEmail: fields.replyEmail, message: fields.message }),
  });
}

function limit(setting, fallback) {
  const n = Number(setting ?? fallback);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error("Invalid contact limit");
  return n;
}

async function sendWithAppsScript(env, { id, name, replyEmail, message }) {
  const timestamp = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({ id, name, replyEmail, message, to: env.CONTACT_TO });
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.CONTACT_MAIL_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(timestamp + "\n" + payload));
  const signature = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const signal = AbortSignal.timeout(20000);
  let response = await fetch(env.CONTACT_MAIL_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timestamp, payload, signature }),
    redirect: "manual",
    signal,
  });
  // ContentService returns its result through a one-time GET. Keep the signed message on the original POST.
  if (response.status === 302 || response.status === 303) {
    const location = new URL(response.headers.get("Location"));
    if (location.origin !== "https://script.googleusercontent.com" || location.username || location.password) return "uncertain";
    response = await fetch(location.href, { method: "GET", redirect: "manual", signal });
  }
  const result = await response.json();
  if (response.ok && result?.accepted === true && result.rejected !== true) return "accepted";
  return result?.accepted === false && result.rejected === true ? "rejected" : "uncertain";
}

async function sendWithResend(env, mail) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "contact/" + mail.id },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      subject: "A message from the academic homepage",
      ...(mail.replyEmail && { reply_to: mail.replyEmail }),
      text: ["Message from the homepage", ...(mail.name ? ["Name: " + mail.name] : []), "", mail.message].join("\n"),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (response.ok) {
    const { id } = await response.json();
    if (typeof id === "string" && id.trim()) return "accepted";
  }
  return [400, 401, 403, 422, 429].includes(response.status) ? "rejected" : "uncertain";
}

export class ContactLedger {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.env = env;
    this.ipLimit = limit(env.CONTACT_IP_DAILY_LIMIT, 10);
    this.siteLimit = limit(env.CONTACT_GLOBAL_DAILY_LIMIT, 100);
    this.cooldownMs = 1000 * limit(env.CONTACT_COOLDOWN_SECONDS, 60);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS receipt (
      id TEXT PRIMARY KEY, payload_tag TEXT NOT NULL, first_ms INTEGER NOT NULL,
      attempt INTEGER NOT NULL, lease_until INTEGER NOT NULL, accepted INTEGER NOT NULL DEFAULT 0
    ); CREATE TABLE IF NOT EXISTS reservation (
      id TEXT NOT NULL, day TEXT NOT NULL, ip_tag TEXT NOT NULL, at_ms INTEGER NOT NULL, PRIMARY KEY (id, day)
    ); CREATE INDEX IF NOT EXISTS quota_day_ip ON reservation(day, ip_tag);
       CREATE INDEX IF NOT EXISTS cooldown_ip_time ON reservation(ip_tag, at_ms);`);
  }

  claim({ id, payloadTag, ipTag }, now) {
    // All checks and reservations commit before the first network await.
    return this.storage.transactionSync(() => {
      const prior = this.sql.exec("SELECT * FROM receipt WHERE id = ?", id).toArray()[0];
      if (prior && prior.payload_tag !== payloadTag) return reply(409, "request_conflict");
      if (prior?.accepted) return reply(200);
      if (prior && now - prior.first_ms >= PROVIDER_RETRY_MS) return reply(409, "retry_expired");
      if (prior && prior.lease_until > now) return reply(503, "delivery_uncertain");

      const day = sydneyDay.format(now);
      this.sql.exec("DELETE FROM reservation WHERE at_ms < ?", now - Math.max(2 * 86400000, this.cooldownMs));
      if (!this.sql.exec("SELECT 1 FROM reservation WHERE id = ? AND day = ?", id, day).toArray().length) {
        const { total, per_ip } = this.sql
          .exec("SELECT count(*) AS total, count(CASE WHEN ip_tag = ? THEN 1 END) AS per_ip FROM reservation WHERE day = ?", ipTag, day)
          .one();
        const cooling = this.sql
          .exec("SELECT 1 FROM reservation WHERE ip_tag = ? AND id != ? AND at_ms > ? LIMIT 1", ipTag, id, now - this.cooldownMs)
          .toArray().length;
        if (total >= this.siteLimit || per_ip >= this.ipLimit || cooling) return reply(429, "rate_limited");
        this.sql.exec("INSERT INTO reservation(id, day, ip_tag, at_ms) VALUES(?,?,?,?)", id, day, ipTag, now);
      }
      const attempt = (prior?.attempt ?? 0) + 1;
      this.sql.exec(
        `INSERT INTO receipt(id,payload_tag,first_ms,attempt,lease_until) VALUES(?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET attempt=excluded.attempt, lease_until=excluded.lease_until`,
        id,
        payloadTag,
        now,
        attempt,
        now + LEASE_MS
      );
      return attempt;
    });
  }

  async fetch(request) {
    const mail = await request.json();
    const attempt = this.claim(mail, Date.now());
    if (attempt instanceof Response) return attempt;

    let outcome = "uncertain";
    try {
      outcome = this.env.CONTACT_MAIL_WEBHOOK_URL ? await sendWithAppsScript(this.env, mail) : await sendWithResend(this.env, mail);
    } catch {
      // Timeouts and incomplete responses can follow a successful delivery.
    }
    if (outcome === "accepted") {
      this.sql.exec("UPDATE receipt SET accepted=1, lease_until=0 WHERE id=?", mail.id);
      return reply(200);
    }
    const rejected = outcome === "rejected";
    this.storage.transactionSync(() => {
      if (attempt === 1 && rejected) {
        // A confirmed first-attempt rejection can safely release its quota slot.
        const removed = this.sql.exec("DELETE FROM receipt WHERE id=? AND attempt=? AND accepted=0", mail.id, attempt).rowsWritten;
        if (removed) this.sql.exec("DELETE FROM reservation WHERE id=?", mail.id);
      } else {
        this.sql.exec("UPDATE receipt SET lease_until=0 WHERE id=? AND attempt=? AND accepted=0", mail.id, attempt);
      }
    });
    return reply(503, rejected && attempt === 1 ? "unavailable" : "delivery_uncertain");
  }
}
