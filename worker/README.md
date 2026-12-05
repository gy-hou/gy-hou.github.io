# Academic assistant Worker

The existing Worker serves chat at its original URL and accepts contact messages at `POST /contact`. Chat reads its existing public academic index and uses DeepSeek. Sending a contact message calls Turnstile and Resend directly. An HTTP 200 with `{"accepted":true}` means the mail provider accepted the message. Inbox delivery and reading are separate events.

## Configuration

Set these Worker **Secrets** in the existing Cloudflare Worker. Enter their values privately in the dashboard or at the interactive prompt from `wrangler secret put NAME` inside `worker/`.

| Secret                 | Purpose                                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEEPSEEK_API_KEY`     | Existing chat connection.                                                                                                                                                                   |
| `TURNSTILE_SECRET_KEY` | Private key for the Turnstile widget. Register the homepage hostname and configure the corresponding public site key in the website. The widget and verifier both use the action `contact`. |
| `RESEND_API_KEY`       | Resend sending key authorized for the verified sender domain.                                                                                                                               |
| `CONTACT_FROM`         | A single bare sender email on that verified domain.                                                                                                                                         |
| `CONTACT_TO`           | A single fixed destination, configured separately from the sender.                                                                                                                          |
| `CONTACT_HASH_KEY`     | Stable high-entropy HMAC secret. Generate 32 random bytes with a trusted password manager. Changing this key invalidates comparisons with previous receipts and resets IP fingerprints.     |

`wrangler.toml` binds the SQLite-backed `ContactLedger` Durable Object as `CONTACT_LEDGER`. Deploy the full Worker directory with Wrangler to apply the `contact-v1` class migration on first release. The contact handler is a second module in the existing Worker. Missing contact configuration leaves chat available and returns HTTP 503 on contact submissions.

The optional Worker variables `CONTACT_IP_DAILY_LIMIT`, `CONTACT_GLOBAL_DAILY_LIMIT`, and `CONTACT_COOLDOWN_SECONDS` take positive integers. Defaults are 10 per trusted Cloudflare source IP, 100 site-wide and 60 seconds between new messages from the same IP. Quotas use the **Australia/Sydney calendar day**, including its daylight-saving transitions. The cooldown extends across midnight.

## Local verification

Run from the repository root using Node 24:

```sh
node --test worker/test/contact.test.mjs
```

The suite uses Node's SQLite implementation and mock responses for both providers. It can run offline without secrets. It covers the HTTP route, fixed mail addresses, rejected fields, chunked body limits, hostname/action verification, concurrency, Sydney day rollover, cooldown, duplicate detection, retries and provider failures. For a local Workers preview, use a private `worker/.dev.vars` file with synthetic settings and local service mocks. Use the explicit `--dry-run` flag with Wrangler to check the bundle without deploying.

## Submission and retry behavior

The request is JSON with `name` (optional, 100 characters), `replyEmail` (optional, 254), `message` (required, 4,000), `requestId` (UUID v4) and `turnstileToken`. Character limits use JavaScript string length. The Worker stops reading bodies larger than 24 KiB. Visitor email is passed as Reply-To. The provider receives plain text containing the original message and optional visitor name. The form accepts only those five fields.

Each retry of the same draft uses the same request ID and a fresh Turnstile token. The Worker checks the token, hostname and action on Cloudflare's verification endpoint. Only the platform-supplied `CF-Connecting-IP` is used for quotas. The one global Durable Object reserves capacity atomically before sending. A definite first-attempt rejection releases the reservation. An unknown outcome retains it because the provider may already have accepted the message. An unresolved request retried on a later Sydney day reserves capacity on that day as well.

Resend receives the same `Idempotency-Key` for every retry of an ID. A short lease limits duplicate concurrent calls. Accepted requests return their original success on subsequent submissions. Changed input with an existing receipt returns HTTP 409. Resend retains idempotency keys for 24 hours, so the Worker stops replaying unresolved submissions after 23 hours. HTTP 409 `retry_expired` means the original delivery could not be confirmed. The public academic email remains available as a separate contact channel.

The ledger stores the UUID, keyed content fingerprint, attempt metadata and acceptance flag. It retains these compact receipts across days to prevent accidental re-sends. Rate-limit reservations contain an HMAC of the IP and are pruned on subsequent submissions after two days or the configured cooldown, whichever is longer. Form text, reply addresses, raw IPs, provider bodies and tokens are not written to the ledger or application logs.

Cloudflare documents [Turnstile server-side verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Durable Object migrations](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) and [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Resend documents [send email](https://resend.com/docs/api-reference/emails/send-email) and [the idempotency window](https://resend.com/docs/dashboard/emails/idempotency-keys).
