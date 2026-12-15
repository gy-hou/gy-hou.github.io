const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = readFileSync(path.join(__dirname, "../../assets/js/chat-widget.js"), "utf8");
const user = (content) => ({ role: "user", content });
const assistant = (content) => ({ role: "assistant", content });
const publicEmail = "academic@example.org";
const worker = "https://worker.example.org";
const contactEndpoint = "https://mail.example.net/v2/inbox/gary?source=website";
const localContact = "http://127.0.0.1:8790/contact";

function mount({
  lang = "en",
  hostname = "site.example.org",
  workerUrl = worker,
  contactUrl = contactEndpoint,
  key = "public-key",
  address = publicEmail,
  preview = false,
  override,
} = {}) {
  const ids = new Map();
  const all = [];
  const requests = [];
  const scripts = [];
  const listeners = new Map();
  let observer;
  let active;
  let challenge;
  function element() {
    const node = {
      dataset: {},
      attrs: {},
      children: [],
      value: "",
      textContent: "",
      setAttribute(key, value) {
        this.attrs[key] = value;
      },
      appendChild(child) {
        this.children.push(child);
        child.remove = () => this.children.splice(this.children.indexOf(child), 1);
      },
      focus() {
        active = this;
        listeners.get("focusin")?.({ target: this });
      },
      querySelectorAll: () => all.filter((item) => item.dataset.ui),
    };
    all.push(node);
    return node;
  }
  const cta = element();
  const document = {
    documentElement: { lang },
    currentScript: { dataset: { workerUrl, contactUrl, publicEmail: address, turnstileSiteKey: key, preview: String(preview) } },
    createElement: element,
    head: {
      appendChild(script) {
        scripts.push(script);
        script.remove = () => scripts.splice(scripts.indexOf(script), 1);
      },
    },
    body: {
      appendChild(wrapper) {
        ids.set(wrapper.id, wrapper);
        for (const [, attrs] of wrapper.innerHTML.matchAll(/<[\w-]+([^>]+)>/g)) {
          const id = attrs.match(/ id="([^"]+)"/)?.[1];
          const key = attrs.match(/ data-ui="([^"]+)"/)?.[1];
          if (!id && !key) continue;
          const node = element();
          node.hidden = /\bhidden\b/.test(attrs);
          node.disabled = /\bdisabled\b/.test(attrs);
          if (id) ids.set(id, node);
          if (key) node.dataset.ui = key;
          if (key === "welcome") ids.get("ai-chat-messages").appendChild(node);
        }
        ids.get("ai-chat-panel").contains = (node) => all.includes(node) && ![cta, wrapper, ids.get("ai-chat-btn")].includes(node);
      },
    },
    addEventListener: (type, listener) => listeners.set(type, listener),
    getElementById: (id) => ids.get(id),
    querySelectorAll: (selector) => (selector === "[data-open-contact]" ? [cta] : []),
  };
  const window = {
    __AI_CHAT_WORKERS__: override ? { academic: override } : undefined,
    matchMedia: () => ({ matches: false }),
    turnstile: {
      render(_, options) {
        challenge = options;
        return "test-challenge";
      },
      reset(id) {
        assert.equal(id, "test-challenge");
      },
    },
  };
  const context = {
    document,
    window,
    crypto,
    URL,
    location: { hostname, href: "http://" + hostname + "/" },
    MutationObserver: class {
      constructor(fn) {
        observer = fn;
      }
      observe() {}
    },
    fetch(url, options) {
      return new Promise((resolve, reject) => requests.push({ url, options, body: JSON.parse(options.body), resolve, reject }));
    },
  };
  const load = () => vm.runInNewContext(source, context);
  load();
  const get = (id) => ids.get(id);
  const input = get("ai-chat-input");
  const send = get("ai-contact-send");
  const message = get("ai-contact-message");
  const name = get("ai-contact-name");
  const email = get("ai-contact-email");
  get("ai-contact").reportValidity = () => Boolean(message.value) && (!email.value || email.value.includes("@"));
  return {
    get,
    text: (key) => all.find((el) => el.dataset.ui === key)?.textContent,
    includesText: (value) => all.some((el) => el.textContent.includes(value)),
    hasChallenge: () => Boolean(challenge),
    requests,
    scripts,
    input,
    send,
    message,
    name,
    email,
    load,
    cta,
    window,
    token: (value = "verified") => challenge.callback(value),
    expire: () => challenge["expired-callback"](),
    verifyFail: () => challenge["error-callback"](),
    active: () => active,
    dropFocus: () => {
      active = document.body;
    },
    escape: () => {
      let handled = false;
      listeners.get("keydown")({
        target: active,
        key: "Escape",
        preventDefault() {
          handled = true;
        },
      });
      return handled;
    },
    localize(language) {
      document.documentElement.lang = language;
      observer();
    },
    openAsk: () => get("ai-chat-btn").onclick(),
    openContact: () => cta.onclick({ preventDefault() {} }),
    enter: (isComposing = false) => input.onkeydown({ key: "Enter", isComposing, preventDefault() {} }),
    transcript: () => get("ai-chat-messages").children.map((item) => item.textContent),
    respond(i, status, data) {
      requests[i].resolve({ status, ok: status >= 200 && status < 300, json: async () => data });
    },
  };
}

test("one bilingual panel opens in the requested mode, retains both drafts and restores focus", () => {
  const ui = mount();
  const panel = ui.get("ai-chat-panel");
  ui.load();
  assert.equal(ui.get("ai-chat-panel"), panel);
  ui.openAsk();
  assert.equal(ui.get("ai-ask").hidden, false);
  assert.equal(ui.get("ai-contact-mode").textContent, "Leave information");
  assert.match(ui.transcript()[0], /his background/);
  ui.input.value = "想讨论一个课题";
  ui.openContact();
  assert.equal(ui.active(), ui.name);
  ui.message.value = "My own draft.";
  ui.localize("zh-CN");
  assert.equal(ui.get("ai-ask-mode").textContent, "了解侯光宇");
  assert.equal(ui.get("ai-contact-mode").textContent, "留言联系");
  assert.equal(ui.send.textContent, "发送留言");
  assert.match(ui.transcript()[0], /我是侯光宇的 AI 助手/);
  assert.equal(ui.escape(), true);
  assert.equal(panel.hidden, true);
  assert.equal(ui.active(), ui.cta);
  ui.openAsk();
  assert.equal(ui.transcript().length, 1);
  assert.equal(ui.input.value, "想讨论一个课题");
  ui.get("ai-use-question").onclick();
  assert.equal(ui.message.value, "My own draft.");
  assert.equal(ui.requests.length, 0);
});

test("pending chat keeps the next question and commits only ordered, answered pairs", async () => {
  const ui = mount({ override: "https://override.example.org" });
  ui.openAsk();
  ui.input.value = "你研究什么？";
  ui.enter(true);
  assert.equal(ui.requests.length, 0);
  const sendAsk = ui.get("ai-chat-send");
  const first = sendAsk.onclick();
  assert.equal(ui.requests[0].url, "https://override.example.org/");
  assert.deepEqual(ui.requests[0].body, { messages: [user("你研究什么？")] });
  assert.equal(ui.requests[0].options.method, "POST");
  assert.equal(ui.requests[0].options.headers["Content-Type"], "application/json");
  ui.input.value = "And workshops?";
  ui.openContact();
  ui.get("ai-chat-close").onclick();
  ui.openAsk();
  ui.enter();
  assert.equal(ui.requests.length, 1);
  ui.respond(0, 200, { reply: "AI 智能体。" });
  await first;
  assert.equal(ui.input.value, "And workshops?");
  const failed = sendAsk.onclick();
  ui.requests[1].reject(new Error("offline"));
  await failed;
  assert.equal(ui.input.value, "And workshops?");
  const second = sendAsk.onclick();
  assert.deepEqual(ui.requests[2].body.messages, [user("你研究什么？"), assistant("AI 智能体。"), user("And workshops?")]);
  ui.respond(2, 200, { reply: "GLEE." });
  await second;
  ui.get("ai-use-question").onclick();
  assert.equal(ui.message.value, "And workshops?");
  assert.equal(ui.requests.length, 3);
  ui.token();
  const contact = ui.send.onclick();
  assert.equal(ui.requests[3].url, contactEndpoint);
  assert.equal(ui.requests[3].body.messages, undefined);
  ui.respond(3, 200, { accepted: true });
  await contact;
});

test("visitors review and edit their own draft, then explicitly submit only those fields", async () => {
  const ui = mount();
  ui.openAsk();
  ui.input.value = "  I have a research idea.  ";
  ui.input.oninput();
  ui.get("ai-use-question").onclick();
  assert.equal(ui.message.value, ui.input.value);
  ui.message.value = "  Reviewed message\nwith original spacing.  ";
  ui.name.value = "Visitor";
  ui.email.value = "visitor@example.org";
  ui.token();
  ui.get("ai-contact").onsubmit({ preventDefault() {} });
  assert.equal(ui.requests.length, 0);
  const submission = ui.send.onclick();
  assert.equal(ui.send.disabled, true);
  ui.send.onclick();
  assert.equal(ui.requests.length, 1);
  const req = ui.requests[0];
  assert.equal(req.url, contactEndpoint);
  assert.deepEqual(req.body, {
    name: "Visitor",
    replyEmail: "visitor@example.org",
    message: ui.message.value,
    requestId: req.body.requestId,
    turnstileToken: "verified",
  });
  assert.match(req.body.requestId, /^[\da-f-]{36}$/);
  ui.respond(0, 200, { accepted: true });
  await submission;
  assert.equal(ui.message.value, "");
  assert.equal(ui.get("ai-contact-status").textContent, "The email service accepted your message for delivery to Gary.");
  assert.equal(ui.get("ai-public-email").href, "mailto:" + publicEmail);
  ui.localize("zh-CN");
  assert.match(ui.get("ai-contact-status").textContent, /邮件服务商已受理/);
});

test("a successful local preview submission is explicitly marked as a demo in either language", async () => {
  const ui = mount({ hostname: "localhost", contactUrl: localContact, preview: true });
  ui.openContact();
  ui.message.value = "Preview only";
  ui.token();
  const pending = ui.send.onclick();
  assert.equal(ui.requests[0].url, localContact);
  ui.respond(0, 200, { accepted: true });
  await pending;
  assert.equal(ui.get("ai-contact-status").textContent, "Demo complete. No email was sent.");
  ui.localize("zh-CN");
  assert.equal(ui.get("ai-contact-status").textContent, "演示已完成，未发送真实邮件。");
});

test("a contact-only site can submit without a chat endpoint", async () => {
  const ui = mount({ workerUrl: "" });
  ui.openAsk();
  ui.input.value = "A question";
  await ui.get("ai-chat-send").onclick();
  assert.equal(ui.requests.length, 0);
  ui.openContact();
  ui.token();
  ui.message.value = "For Gary";
  const pending = ui.send.onclick();
  assert.equal(ui.requests[0].url, contactEndpoint);
  ui.respond(0, 200, { accepted: true });
  await pending;
});

test("a missing or unusable contact endpoint never falls back to a configured chat worker", async () => {
  const localChat = "http://127.0.0.1:8787/ask";
  for (const config of [
    { contactUrl: "" },
    { contactUrl: "https://" },
    { contactUrl: "not a url" },
    { contactUrl: "/contact" },
    { contactUrl: "mail.example.net/contact" },
    { contactUrl: "http://mail.example.net/contact" },
    { contactUrl: localContact },
    { contactUrl: "https://localhost/contact" },
    { contactUrl: "https://127.0.0.2/contact" },
    { contactUrl: "https://messages.localhost./contact" },
    { contactUrl: "https://[::ffff:127.0.0.1]/contact" },
    { hostname: "localhost", workerUrl: localChat, contactUrl: contactEndpoint },
  ]) {
    const ui = mount(config);
    ui.openContact();
    assert.equal(ui.get("ai-contact").hidden, true);
    assert.equal(ui.get("ai-public-email").href, "mailto:" + publicEmail);
    assert.equal(ui.hasChallenge(), false);
    await ui.send.onclick();
    assert.equal(ui.requests.length, 0);
    ui.openAsk();
    ui.input.value = "A question";
    const pending = ui.get("ai-chat-send").onclick();
    assert.equal(ui.requests[0].url, config.workerUrl || worker + "/");
    ui.respond(0, 200, { reply: "An answer" });
    await pending;
  }
});

test("a failed contact keeps fields, retries with the same ID and a fresh token, never treats plain model text as a receipt", async () => {
  const ui = mount({ lang: "zh-CN" });
  ui.openContact();
  ui.message.value = "留言";
  ui.token("first");
  const first = ui.send.onclick();
  ui.respond(0, 200, { reply: "已发送" });
  await first;
  const id = ui.requests[0].body.requestId;
  assert.match(ui.get("ai-contact-status").textContent, /无法确认/);
  assert.equal(ui.message.value, "留言");
  assert.equal(ui.send.disabled, true);
  ui.get("ai-chat-close").onclick();
  ui.openContact();
  ui.token("second");
  const second = ui.send.onclick();
  assert.equal(ui.requests[1].body.requestId, id);
  assert.equal(ui.requests[1].body.turnstileToken, "second");
  ui.respond(1, 429, { error: "rate_limited" });
  await second;
  assert.match(ui.get("ai-contact-status").textContent, /限制/);
  ui.message.value = "修订后的留言";
  ui.token("third");
  const third = ui.send.onclick();
  assert.notEqual(ui.requests[2].body.requestId, id);
  ui.respond(2, 503, { accepted: true, error: "unavailable" });
  await third;
  assert.equal(ui.message.value, "修订后的留言");
  assert.match(ui.get("ai-contact-status").textContent, /暂时不可用/);
});

test("without a configured email address or form the contact link keeps its native action and the assistant offers chat only", async () => {
  const missing = mount({ key: "", address: "" });
  assert.equal(missing.get("ai-public-email").hidden, true);
  assert.equal(missing.cta.onclick, undefined);
  missing.openAsk();
  assert.equal(missing.get("ai-chat-modes").hidden, true);
  assert.equal(missing.get("ai-contact").hidden, true);
  assert.doesNotMatch(missing.transcript()[0], /leave him a message/);
  missing.localize("zh-CN");
  assert.doesNotMatch(missing.transcript()[0], /留言/);
  missing.input.value = "Tell me about the research.";
  missing.input.oninput();
  assert.equal(missing.get("ai-use-question").hidden, true);
  const pending = missing.get("ai-chat-send").onclick();
  assert.equal(missing.requests[0].url, worker + "/");
  missing.respond(0, 200, { reply: "An example answer." });
  await pending;
  assert.ok(missing.transcript().includes("An example answer."));
  assert.equal(missing.get("ai-use-question").hidden, true);
  assert.equal(missing.scripts.length, 0);
});

test("contact offers one localized native email link without displaying the address", async () => {
  for (const key of ["", "public-key"]) {
    const ui = mount({ key });
    ui.openContact();
    assert.equal(ui.get("ai-contact-pane").hidden, false);
    assert.equal(ui.get("ai-contact").hidden, !key);
    assert.equal(ui.get("ai-chat-modes").hidden, false);
    assert.equal(ui.get("ai-contact-mode").attrs["aria-pressed"], "true");
    const link = ui.get("ai-public-email");
    assert.equal(ui.active(), key ? ui.name : link);
    assert.equal(link.hidden, false);
    assert.equal(link.href, "mailto:" + publicEmail);
    assert.equal(link.onclick, undefined);
    assert.equal(link.textContent, "Email Gary");
    assert.equal(ui.includesText(publicEmail), false);
    assert.match(ui.text("explanation"), /Gary.*email address/);
    ui.localize("zh-CN");
    assert.equal(link.textContent, "给 Gary 发邮件");
    assert.equal(ui.includesText(publicEmail), false);
    assert.match(ui.text("explanation"), /助手 Gary 留言.*回复.*邮箱/);
    assert.equal(ui.hasChallenge(), Boolean(key));
    ui.get("ai-ask-mode").onclick();
    ui.input.value = "A draft";
    ui.input.oninput();
    assert.equal(ui.get("ai-use-question").hidden, !key);
    ui.get("ai-contact-mode").onclick();
    await ui.send.onclick();
    assert.equal(ui.requests.length, 0);
    assert.equal(ui.escape(), true);
    assert.equal(ui.active(), ui.cta);
  }
});

test("missing services, unavailable proofs and invalid fields cannot dispatch contact", async () => {
  const local = mount({ hostname: "localhost", address: "", preview: true });
  local.openAsk();
  local.input.value = "Will not leave localhost";
  await local.get("ai-chat-send").onclick();
  assert.equal(local.cta.onclick, undefined);
  assert.equal(local.get("ai-chat-modes").hidden, true);
  assert.equal(local.requests.length, 0);
  assert.equal(local.send.disabled, true);
  assert.equal(local.get("ai-chat-preview").hidden, false);
  const ui = mount({ hostname: "localhost", contactUrl: localContact });
  ui.openContact();
  ui.token();
  ui.message.value = "  ";
  await ui.send.onclick();
  ui.message.value = "Hello";
  ui.email.value = "bad";
  await ui.send.onclick();
  assert.equal(ui.requests.length, 0);
  ui.expire();
  assert.equal(ui.send.disabled, true);
  ui.verifyFail();
  assert.equal(ui.get("ai-verify-retry").hidden, false);
  ui.get("ai-verify-retry").onclick();
  ui.token("new");
  assert.equal(ui.send.disabled, false);
});

test("the async verification script retries a failed download and renders through its explicit onload callback", () => {
  const ui = mount();
  const api = ui.window.turnstile;
  delete ui.window.turnstile;
  Object.defineProperty(api, "ready", {
    get() {
      assert.fail("An asynchronously loaded Turnstile script cannot use turnstile.ready()");
    },
  });

  ui.openContact();
  ui.openContact();
  assert.equal(ui.scripts.length, 1);
  const first = ui.scripts[0];
  const url = new URL(first.src);
  assert.equal(url.origin + url.pathname, "https://challenges.cloudflare.com/turnstile/v0/api.js");
  assert.equal(url.searchParams.get("render"), "explicit");
  const callback = url.searchParams.get("onload");
  assert.equal(callback, "academicContactTurnstileReady");
  assert.equal(typeof ui.window[callback], "function");
  assert.equal(first.async, true);
  assert.equal(ui.send.disabled, true);
  first.onerror();
  assert.equal(ui.scripts.length, 0);
  assert.equal(ui.window[callback], undefined);
  assert.equal(ui.get("ai-verify-retry").hidden, false);

  ui.get("ai-verify-retry").onclick();
  assert.equal(ui.scripts.length, 1);
  assert.notEqual(ui.scripts[0], first);
  assert.equal(ui.scripts[0].src, first.src);
  assert.equal(ui.hasChallenge(), false);
  ui.window.turnstile = api;
  ui.window[callback]();
  assert.equal(ui.window[callback], undefined);
  assert.equal(ui.hasChallenge(), true);
  assert.equal(ui.send.disabled, true);
  ui.token();
  assert.equal(ui.send.disabled, false);
  assert.equal(ui.get("ai-verify-retry").hidden, true);
});

test("Escape after a disabled send restores the opener and a late receipt does not steal focus", async () => {
  const ui = mount();
  const panel = ui.get("ai-chat-panel");
  ui.openContact();
  ui.message.value = "Keyboard test";
  ui.token();
  ui.send.focus();
  const pending = ui.send.onclick();
  assert.equal(ui.send.disabled, true);
  ui.dropFocus();
  assert.equal(ui.escape(), true);
  assert.equal(panel.hidden, true);
  assert.equal(ui.active(), ui.cta);

  ui.openAsk();
  ui.respond(0, 200, { accepted: true });
  await pending;
  assert.equal(ui.active(), ui.input);
  assert.equal(ui.get("ai-ask").hidden, false);

  // A different page control or dialog owns its own Escape, even if it later loses focus.
  ui.cta.focus();
  assert.equal(ui.escape(), false);
  ui.dropFocus();
  assert.equal(ui.escape(), false);
  assert.equal(panel.hidden, false);
});
