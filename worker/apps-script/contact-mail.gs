// Deploy as a web app that runs as the owner. The Worker signs each request.
const MAX_ENVELOPE_LENGTH = 32000;
const SIGNATURE_WINDOW_SECONDS = 300;
const RECEIPT_LIFETIME_MS = 25 * 60 * 60 * 1000;
const RECEIPT_PREFIX = "contact:";
const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAILBOX = /^[A-Z0-9_+'%=-]+(?:\.[A-Z0-9_+'%=-]+)*@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i;

function doPost(event) {
  const rejected = { accepted: false, rejected: true };
  const properties = PropertiesService.getScriptProperties();
  const recipient = properties.getProperty("CONTACT_TO");
  const secret = properties.getProperty("CONTACT_MAIL_WEBHOOK_SECRET");
  const mail = readSignedMail(event, recipient, secret);
  if (!mail) return jsonReply(rejected);

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return jsonReply({ accepted: false });
  try {
    const now = Date.now();
    const key = RECEIPT_PREFIX + mail.id;
    const receipt = properties.getProperty(key);
    if (receipt) {
      const previous = JSON.parse(receipt);
      if (now - previous.time < RECEIPT_LIFETIME_MS) return jsonReply({ accepted: previous.accepted });
    }
    if (!MailApp.getRemainingDailyQuota()) return jsonReply(rejected);
    for (const [name, value] of Object.entries(properties.getProperties())) {
      if (name.startsWith(RECEIPT_PREFIX) && now - JSON.parse(value).time >= RECEIPT_LIFETIME_MS) properties.deleteProperty(name);
    }
    // Record the attempt before asking MailApp to send. A lost acknowledgement
    // must not cause a second message on a retry.
    properties.setProperty(key, JSON.stringify({ time: now, accepted: false }));
    MailApp.sendEmail({
      to: recipient,
      subject: "A message from the academic homepage",
      body: ["Message from the homepage", ...(mail.name ? ["Name: " + mail.name] : []), "", mail.message].join("\n"),
      ...(mail.replyEmail ? { replyTo: mail.replyEmail } : {}),
    });
    properties.setProperty(key, JSON.stringify({ time: now, accepted: true }));
    return jsonReply({ accepted: true });
  } catch {
    return jsonReply({ accepted: false });
  } finally {
    lock.releaseLock();
  }
}

function readSignedMail(event, recipient, secret) {
  const body = event?.postData?.contents;
  if (!body || body.length > MAX_ENVELOPE_LENGTH || !MAILBOX.test(recipient || "") || !/^[a-f0-9]{64}$/.test(secret || "")) return null;
  try {
    const { timestamp, payload, signature } = JSON.parse(body);
    if (
      !Number.isSafeInteger(timestamp) ||
      Math.abs(Math.floor(Date.now() / 1000) - timestamp) > SIGNATURE_WINDOW_SECONDS ||
      typeof payload !== "string" ||
      typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/.test(signature)
    )
      return null;
    const expected = Utilities.computeHmacSha256Signature(timestamp + "\n" + payload, secret, Utilities.Charset.UTF_8);
    let difference = 0;
    for (let index = 0; index < expected.length; index++) {
      difference |= (expected[index] & 255) ^ parseInt(signature.slice(2 * index, 2 * index + 2), 16);
    }
    if (difference !== 0) return null;
    const { id, to, name, replyEmail, message } = JSON.parse(payload);
    if (
      typeof id !== "string" ||
      !REQUEST_ID.test(id) ||
      to !== recipient ||
      typeof name !== "string" ||
      name.length > 100 ||
      typeof replyEmail !== "string" ||
      replyEmail.length > 254 ||
      (replyEmail !== "" && !MAILBOX.test(replyEmail)) ||
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 4000
    )
      return null;
    return { id, name, replyEmail, message };
  } catch {
    return null;
  }
}

function jsonReply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
