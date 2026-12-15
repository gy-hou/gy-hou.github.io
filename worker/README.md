# Academic assistant and contact Workers

The homepage uses `academic-ai-chat` for questions and `bot-gary-contact` for `POST /contact`. The contact Worker verifies Turnstile tokens and sends through Google Apps Script. An HTTP 200 with `{"accepted":true}` means the mail service accepted the message for delivery.

## Configuration

1. Run `wrangler login` and authorize the Cloudflare account that owns `bot-gary-contact`. Check the account with `wrangler whoami`.
2. Use the **Gary Homepage Contact** Turnstile widget. It uses **Managed** mode and allows `gy-hou.github.io`. Keep its public site key for the site configuration.
3. Save [the Apps Script source](apps-script/contact-mail.gs) in the Gmail owner's **Gary Homepage Contact Mailer** project. Set the private script properties `CONTACT_TO` and `CONTACT_MAIL_WEBHOOK_SECRET`. Deploy as a Web app that runs as the owner and accepts requests from **Anyone**. The owner authorizes MailApp. The script checks each request's timestamp and HMAC signature before it sends to the fixed recipient.
4. Run `wrangler deploy --config worker/wrangler.contact.toml` from the repository root. This applies the SQLite `ContactLedger` migration and connects the `CONTACT_LEDGER` binding.
5. Under **Workers & Pages → bot-gary-contact → Settings → Runtime variables and secrets**, add the secrets below. For a CLI equivalent, use `wrangler secret put NAME --config worker/wrangler.contact.toml`.

| Secret                        | Purpose                                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TURNSTILE_SECRET_KEY`        | Private key for the Turnstile widget. The widget and verifier both use the action `contact`.                                                           |
| `CONTACT_MAIL_WEBHOOK_URL`    | The Google Apps Script Web app URL ending in `/exec`.                                                                                                  |
| `CONTACT_MAIL_WEBHOOK_SECRET` | The same 64-character lower-case hex value as the private Apps Script property. Generate once with `openssl rand -hex 32`.                             |
| `CONTACT_TO`                  | The fixed receiving address `garyofhou@gmail.com`. It must match the Apps Script property.                                                             |
| `CONTACT_HASH_KEY`            | Generate once, for example with `openssl rand -hex 32`. Changing the secret invalidates comparisons with previous receipts and resets IP fingerprints. |

Set `assistant.contact_url` in `_config.yml` to the deployed URL ending in `/contact` and set `assistant.turnstile_site_key` to the public site key when the Worker is ready. The homepage shows a direct email link while the public key is blank. Confirm intake with one browser submission, then check that the message arrives in Gary’s Gmail and the **Reply** composer uses the visitor's reply address.

The chat deployment uses `wrangler.toml` and its own `DEEPSEEK_API_KEY`.

The optional Worker variables `CONTACT_IP_DAILY_LIMIT`, `CONTACT_GLOBAL_DAILY_LIMIT`, and `CONTACT_COOLDOWN_SECONDS` take positive integers. Defaults are 10 per trusted Cloudflare source IP, 100 site-wide and 60 seconds between new messages from the same IP. Quotas use the **Australia/Sydney calendar day**, including its daylight-saving transitions. The cooldown extends across midnight.

## Local verification

Run from the repository root using Node 24:

```sh
node --test worker/test/*.test.mjs
wrangler deploy --config worker/wrangler.contact.toml --dry-run
```

The suite uses Node's SQLite implementation and mock responses for both providers. It can run offline without secrets. It covers the HTTP route, fixed mail addresses, rejected fields, chunked body limits, hostname/action verification, concurrency, Sydney day rollover, cooldown, duplicate detection, retries and provider failures. For a local Workers preview, use a private `worker/.dev.vars` file with synthetic settings and local service mocks. Use the explicit `--dry-run` flag with Wrangler to check the bundle without deploying.

## Submission and retry behavior

The request is JSON with `name` (optional, 100 characters), `replyEmail` (optional, 254), `message` (required, 4,000), `requestId` (UUID v4) and `turnstileToken`. Character limits use JavaScript string length. The Worker stops reading bodies larger than 24 KiB. Visitor email is passed as Reply-To. The provider receives plain text containing the original message and optional visitor name. The form accepts only those five fields.

Each retry of the same draft uses the same request ID and a fresh Turnstile token. The Worker checks the token, hostname and action on Cloudflare's verification endpoint. Only the platform-supplied `CF-Connecting-IP` is used for quotas. The one global Durable Object reserves capacity atomically before sending. A definite first-attempt rejection releases the reservation. An unknown outcome retains it because the provider may already have accepted the message. An unresolved request retried on a later Sydney day reserves capacity on that day as well.

A short lease limits duplicate concurrent calls. The Worker sends the same request ID on retries, and Apps Script records the ID before calling MailApp. Accepted requests return their original success on subsequent submissions. Changed input with an existing receipt returns HTTP 409. The Worker stops replaying unresolved submissions after 23 hours, before Apps Script expires its receipts. HTTP 409 `retry_expired` means the original delivery could not be confirmed. Visitors can also use the homepage's direct email link.

The ledger stores the UUID, keyed content fingerprint, attempt metadata and acceptance flag. It retains these compact receipts across days to prevent accidental re-sends. Rate-limit reservations contain an HMAC of the IP and are pruned on subsequent submissions after two days or the configured cooldown, whichever is longer. Form text, reply addresses, raw IPs, provider bodies and tokens are not written to the ledger or application logs.

Previously configured Workers can still use Resend via `RESEND_API_KEY`, `CONTACT_FROM` and `CONTACT_TO` when `CONTACT_MAIL_WEBHOOK_URL` is blank.

Cloudflare documents [Turnstile server-side verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Durable Object migrations](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) and [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Google documents [Apps Script web apps](https://developers.google.com/apps-script/guides/web), [MailApp](https://developers.google.com/apps-script/reference/mail/mail-app) and [sending quotas](https://developers.google.com/apps-script/guides/services/quotas).
