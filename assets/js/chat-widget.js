// One non-modal assistant. Chat history and unsubmitted messages stay in this page.
(function () {
  if (document.getElementById("ai-chat-wrapper")) return;
  const config = document.currentScript.dataset;
  const isLocal = (hostname) => ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  const localPage = isLocal(location.hostname);
  let workerUrl;
  const configuredWorker = window.__AI_CHAT_WORKERS__?.academic || config.workerUrl;
  if (configuredWorker) {
    const url = new URL(configuredWorker, location.href);
    if ((url.protocol === "https:" || (isLocal(url.hostname) && url.protocol === "http:")) && (!localPage || isLocal(url.hostname))) {
      workerUrl = url.href;
    }
  }
  const publicEmail = config.publicEmail;
  const siteKey = config.turnstileSiteKey?.trim();
  const contactEnabled = Boolean(workerUrl && siteKey);
  const messages = [];
  let lastQuestion = "";
  let opener;
  let submission;
  let challengeId;
  let challengeLoading = false;
  let verificationToken = "";
  const strings = {
    title: ["AI Assistant", "AI 助手"],
    close: ["Close assistant", "关闭助手"],
    preview: ["Local preview · Demo replies and messages. No email is sent.", "本地预览 · 问答和留言均为演示，不会发送邮件。"],
    ask: ["Ask about Guangyu", "了解侯光宇"],
    contact: ["Leave a message", "留言联系"],
    modes: ["Assistant mode", "助手模式"],
    welcome: contactEnabled
      ? [
          "Hi, I’m Guangyu’s AI assistant. I can help you explore his background, research and projects, or leave him a message.",
          "你好，我是侯光宇的 AI 助手。你可以向我了解他的背景、研究与项目，也可以在这里给他留言。",
        ]
      : [
          "Hi, I’m Guangyu’s AI assistant. I can help you explore his background, research and projects.",
          "你好，我是侯光宇的 AI 助手。你可以向我了解他的背景、研究与项目。",
        ],
    question: ["Ask a question…", "输入你的问题…"],
    send: ["Send", "发送"],
    thinking: ["Thinking…", "思考中…"],
    networkError: ["Network error. Please try again.", "网络连接失败，请重试。"],
    chatUnavailable: ["The assistant is unavailable. Please try again later.", "问答服务暂时不可用，请稍后重试。"],
    draft: ["Use my question as a message draft", "将我的问题用作留言草稿"],
    reviewDraft: ["Review my message draft", "查看我的留言草稿"],
    explanation: [
      "Leave a message for Guangyu below. Please include your email address if you’d like a reply.",
      "你可以在这里给侯光宇留言。如果希望收到回复，请留下你的邮箱。",
    ],
    name: ["Name (optional)", "姓名（选填）"],
    email: ["Reply email (optional)", "回复邮箱（选填）"],
    message: ["Message", "留言"],
    sendMessage: ["Send message", "发送留言"],
    sending: ["Sending…", "发送中…"],
    accepted: ["Thanks — your message has been received.", "谢谢，你的留言已收到。"],
    direct: ["Contact by email", "直接邮件联系"],
    verifying: ["Verifying…", "正在验证…"],
    verifyError: ["Verification failed. Please try again.", "验证失败，请重试。"],
    retryVerify: ["Retry verification", "重新验证"],
    invalid: ["Please check your details and enter a message.", "请核对表单并填写留言。"],
    unavailable: ["Message delivery is unavailable. You can use the email address below.", "留言服务暂时不可用，你可以使用下方邮箱联系。"],
    uncertain: [
      "Delivery could not be confirmed. Retry the same message or contact Guangyu by email.",
      "暂时无法确认是否收到。可重试同一条留言，或通过下方邮箱联系。",
    ],
    rateLimit: ["The message limit has been reached. Please try again later or use email.", "留言已达到频率或数量限制，请稍后重试或使用邮箱。"],
    expired: ["This submission can no longer be retried. Please follow up by email.", "这次提交已无法重试，请通过邮箱联系。"],
  };

  const icon = (name) =>
    `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="${config.iconsUrl}#${name}"></use></svg>`;
  const wrapper = document.createElement("div");
  wrapper.id = "ai-chat-wrapper";
  wrapper.innerHTML = `
    <button type="button" id="ai-chat-btn" aria-controls="ai-chat-panel" aria-expanded="false">
      ${icon("chat")}
    </button>
    <section id="ai-chat-panel" role="dialog" aria-labelledby="ai-chat-title" hidden>
      <header id="ai-chat-header"><span id="ai-chat-title" data-ui="title"></span><button type="button" id="ai-chat-close">${icon(
        "close"
      )}</button></header>
      <p id="ai-chat-preview" data-ui="preview" hidden></p>
      <div id="ai-chat-modes" role="group">
        <button type="button" id="ai-ask-mode" aria-controls="ai-ask" aria-pressed="true" data-ui="ask"></button>
        <button type="button" id="ai-contact-mode" aria-controls="ai-contact" aria-pressed="false" data-ui="contact"></button>
      </div>
      <div id="ai-ask">
        <div id="ai-chat-messages" role="log" aria-live="polite"><div class="ai-chat-msg ai-chat-assistant" data-ui="welcome"></div></div>
        <button type="button" id="ai-use-question" data-ui="draft" hidden></button>
        <div id="ai-chat-input-row"><input id="ai-chat-input" type="text" maxlength="200"><button type="button" id="ai-chat-send" data-ui="send"></button></div>
      </div>
      <form id="ai-contact" hidden>
        <p data-ui="explanation"></p>
        <label for="ai-contact-name" data-ui="name"></label><input id="ai-contact-name" autocomplete="name" maxlength="100">
        <label for="ai-contact-email" data-ui="email"></label><input id="ai-contact-email" type="email" autocomplete="email" maxlength="254">
        <label for="ai-contact-message" data-ui="message"></label><textarea id="ai-contact-message" rows="4" maxlength="4000" required></textarea>
        <div id="ai-verification"></div><p id="ai-verify-status" role="status"></p>
        <button type="button" id="ai-verify-retry" data-ui="retryVerify" hidden></button>
        <button type="button" id="ai-contact-send" data-ui="sendMessage" disabled></button>
        <p id="ai-contact-status" role="status"></p>
      </form>
      <p id="ai-contact-fallback" hidden><span data-ui="direct"></span> · <a id="ai-public-email"></a></p>
    </section>`;
  document.body.appendChild(wrapper);
  const el = (id) => document.getElementById(id);
  const panel = el("ai-chat-panel");
  const launcher = el("ai-chat-btn");
  const ask = el("ai-ask");
  const form = el("ai-contact");
  const input = el("ai-chat-input");
  const askSend = el("ai-chat-send");
  const draftButton = el("ai-use-question");
  const message = el("ai-contact-message");
  const name = el("ai-contact-name");
  const email = el("ai-contact-email");
  const send = el("ai-contact-send");
  const status = el("ai-contact-status");
  const verifyStatus = el("ai-verify-status");
  const retryVerify = el("ai-verify-retry");
  const publicLink = el("ai-public-email");
  el("ai-chat-preview").hidden = !(localPage && config.preview === "true");
  el("ai-chat-modes").hidden = !contactEnabled;
  publicLink.textContent = publicEmail;
  publicLink.href = "mailto:" + publicEmail;

  const lang = () => (document.documentElement.lang.toLowerCase().startsWith("zh") ? "zh" : "en");
  const t = (key) => strings[key][lang() === "zh" ? 1 : 0];
  function setText(node, key) {
    if (key) node.dataset.ui = key;
    else delete node.dataset.ui;
    node.textContent = key ? t(key) : "";
  }
  function translate() {
    wrapper.querySelectorAll("[data-ui]").forEach((node) => setText(node, node.dataset.ui));
    launcher.title = t("title");
    launcher.setAttribute("aria-label", t("title"));
    el("ai-chat-close").setAttribute("aria-label", t("close"));
    el("ai-chat-modes").setAttribute("aria-label", t("modes"));
    input.placeholder = t("question");
    input.setAttribute("aria-label", t("question"));
  }
  translate();
  new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  function updateDraftButton() {
    draftButton.hidden = !contactEnabled || !(input.value.trim() || lastQuestion);
    setText(draftButton, message.value ? "reviewDraft" : "draft");
  }
  function openMode(contact, trigger) {
    if (trigger) opener = trigger;
    panel.hidden = false;
    launcher.hidden = true;
    launcher.setAttribute("aria-expanded", "true");
    ask.hidden = contact;
    form.hidden = !contact;
    el("ai-contact-fallback").hidden = !contact;
    el("ai-ask-mode").setAttribute("aria-pressed", String(!contact));
    el("ai-contact-mode").setAttribute("aria-pressed", String(contact));
    if (contact) {
      prepareVerification();
      (message.value ? message : name).focus();
    } else {
      updateDraftButton();
      input.focus();
    }
  }
  function close() {
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute("aria-expanded", "false");
    (opener || launcher).focus();
  }
  launcher.onclick = () => openMode(false, launcher);
  if (contactEnabled) {
    document.querySelectorAll("[data-open-contact]").forEach((trigger) => {
      trigger.onclick = (event) => {
        event.preventDefault();
        openMode(true, trigger);
      };
    });
    el("ai-ask-mode").onclick = () => openMode(false);
    el("ai-contact-mode").onclick = () => openMode(true);
    draftButton.onclick = () => {
      if (!message.value && !message.readOnly) message.value = input.value.trim() ? input.value : lastQuestion;
      openMode(true);
      message.focus();
    };
  }
  el("ai-chat-close").onclick = close;
  // Disabling a focused send button can move keyboard events to the page body.
  let lastFocusInPanel = false;
  document.addEventListener("focusin", (event) => {
    if (event.target !== document.body) lastFocusInPanel = panel.contains(event.target);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || panel.hidden) return;
    if (!panel.contains(event.target) && !(event.target === document.body && lastFocusInPanel)) return;
    event.preventDefault();
    close();
  });
  input.oninput = updateDraftButton;
  input.onkeydown = (event) => {
    if (event.key === "Enter" && !event.isComposing && !event.shiftKey) {
      event.preventDefault();
      sendQuestion();
    }
  };
  askSend.onclick = sendQuestion;

  function chatLine(role, text, key) {
    const node = document.createElement("div");
    node.className = "ai-chat-msg ai-chat-" + role;
    if (key) setText(node, key);
    else node.textContent = text;
    const log = el("ai-chat-messages");
    log.appendChild(node);
    log.scrollTop = log.scrollHeight;
    return node;
  }
  async function sendQuestion() {
    const text = input.value.trim();
    if (askSend.disabled || !text) return;
    askSend.disabled = true;
    input.value = "";
    lastQuestion = text;
    chatLine("user", text);
    updateDraftButton();
    const thinking = chatLine("assistant", "", "thinking");
    const question = { role: "user", content: text };
    let errorKey = "chatUnavailable";
    try {
      if (workerUrl) {
        const response = await post(workerUrl, { messages: messages.concat(question) });
        if (response.ok) {
          const { reply } = await response.json();
          if (typeof reply === "string" && reply.trim()) {
            messages.push(question, { role: "assistant", content: reply });
            chatLine("assistant", reply);
            return;
          }
        }
      }
    } catch {
      errorKey = "networkError";
    } finally {
      thinking.remove();
      askSend.disabled = false;
    }
    chatLine("assistant", "", errorKey);
    if (!input.value) input.value = text;
  }
  function post(url, payload) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  function updateSend() {
    send.disabled = message.readOnly || !verificationToken;
  }
  function verificationFailed() {
    verificationToken = "";
    setText(verifyStatus, "verifyError");
    retryVerify.hidden = false;
    updateSend();
    return true;
  }
  function renderVerification() {
    challengeLoading = false;
    try {
      challengeId = window.turnstile.render(el("ai-verification"), {
        sitekey: siteKey,
        action: "contact",
        size: window.matchMedia("(max-width: 360px)").matches ? "compact" : "flexible",
        appearance: "interaction-only",
        language: lang() === "zh" ? "zh-cn" : "en",
        retry: "never",
        callback(token) {
          verificationToken = token;
          setText(verifyStatus);
          retryVerify.hidden = true;
          updateSend();
        },
        "expired-callback": () => {
          verificationToken = "";
          setText(verifyStatus, "verifying");
          updateSend();
        },
        "error-callback": verificationFailed,
        "timeout-callback": verificationFailed,
      });
    } catch {
      verificationFailed();
    }
  }
  function prepareVerification() {
    if (challengeLoading || challengeId != null) return;
    setText(verifyStatus, "verifying");
    retryVerify.hidden = true;
    if (window.turnstile) return renderVerification();
    challengeLoading = true;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => {
      if (window.turnstile?.ready) window.turnstile.ready(renderVerification);
      else {
        challengeLoading = false;
        script.remove();
        verificationFailed();
      }
    };
    script.onerror = () => {
      script.remove();
      challengeLoading = false;
      verificationFailed();
    };
    document.head.appendChild(script);
  }
  function resetVerification() {
    verificationToken = "";
    retryVerify.hidden = true;
    updateSend();
    if (challengeId != null) {
      setText(verifyStatus, "verifying");
      window.turnstile.reset(challengeId);
    } else prepareVerification();
  }
  retryVerify.onclick = resetVerification;
  form.onsubmit = (event) => event.preventDefault();
  form.oninput = () => {
    if (!message.readOnly && status.dataset.ui !== "unavailable") setText(status);
  };
  send.onclick = async function () {
    if (send.disabled || form.hidden || panel.hidden) return;
    if (!form.reportValidity() || !message.value.trim()) {
      setText(status, "invalid");
      return;
    }
    const fields = { name: name.value, replyEmail: email.value, message: message.value };
    const fingerprint = JSON.stringify(fields);
    if (submission?.fingerprint !== fingerprint) submission = { fingerprint, id: crypto.randomUUID() };
    const requestId = submission.id;
    for (const field of [name, email, message]) field.readOnly = true;
    updateSend();
    setText(status, "sending");
    try {
      const response = await post(new URL("/contact", workerUrl).href, { ...fields, requestId, turnstileToken: verificationToken });
      const data = await response.json();
      if (response.status === 200 && data.accepted === true) {
        name.value = email.value = message.value = "";
        submission = undefined;
        setText(status, "accepted");
      } else {
        const errors = {
          invalid_fields: "invalid",
          verification_failed: "verifyError",
          request_conflict: "expired",
          retry_expired: "expired",
          rate_limited: "rateLimit",
          unavailable: "unavailable",
          delivery_uncertain: "uncertain",
        };
        setText(status, errors[data.error] || "uncertain");
      }
    } catch {
      setText(status, "uncertain");
    } finally {
      for (const field of [name, email, message]) field.readOnly = false;
      resetVerification();
      updateDraftButton();
    }
  };
})();
