const money = (value) => new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0
}).format(value);

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;"
})[character]);

export function createChatController({productId = null, contextText = "RAG từ catalog demo"} = {}) {
  const windowElement = document.querySelector("#chatWindow");
  const dock = document.querySelector("#chatDock");
  const messages = document.querySelector("#chatMessages");
  const form = document.querySelector("#chatForm");
  const input = document.querySelector("#chatInput");
  const submit = form?.querySelector("button[type='submit']");
  const context = document.querySelector("#chatContext");
  const suggestions = document.querySelectorAll("#chatSuggestions button");
  const products = window.DEMO_DATA.products;
  const history = [];
  let sending = false;
  let opener;
  let retryButton;

  if (!windowElement || !dock || !messages || !form || !input || !submit) {
    return {open() {}, close() {}};
  }

  if (context) context.textContent = contextText;

  function scrollToLatest() {
    messages.scrollTop = messages.scrollHeight;
  }

  function addTextMessage(text, role = "assistant") {
    const node = document.createElement("div");
    node.className = `chat-message ${role}`;
    node.textContent = text;
    messages.appendChild(node);
    scrollToLatest();
    return node;
  }

  function addAssistantResponse(payload) {
    const node = document.createElement("div");
    node.className = "chat-message assistant chat-response";
    const recommendations = payload.needsClarification ? [] : (payload.recommendations || []);
    const cards = recommendations.filter(({productId}) => products.some(({id}) => id === productId)).map((item) => `
      <article class="chat-product-card">
        <div class="chat-product-heading">
          <strong>${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(item.availability)}</span>
        </div>
        <div class="chat-product-meta">
          <span>${money(item.price)}</span>
          <span>${escapeHtml(item.duration)}</span>
          <span>BH ${escapeHtml(item.warranty)}</span>
        </div>
        <p>${escapeHtml(item.reason)}</p>
        <a href="product.html?id=${encodeURIComponent(item.productId)}">Xem chi tiết →</a>
      </article>
    `).join("");

    const clarification = payload.needsClarification ? '<strong class="chat-clarification">Cần làm rõ nhu cầu</strong>' : "";
    node.innerHTML = `${clarification}<p class="chat-answer">${escapeHtml(payload.clarifyingQuestion || payload.answer)}</p>${cards}`;
    messages.appendChild(node);
    scrollToLatest();
  }

  async function requestChat(question) {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({question, productId, history})
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || typeof payload.answer !== "string") throw new Error(payload.error || "Dịch vụ chat chưa sẵn sàng.");
    return payload;
  }

  function open(trigger) {
    if (trigger) opener = trigger;
    windowElement.hidden = false;
    dock.classList.add("open");
    dock.querySelector("[data-open-chat]").setAttribute("aria-expanded", "true");
    if (opener) opener.setAttribute("aria-expanded", "true");
    (sending ? windowElement.querySelector("[data-close-chat]") : input).focus();
  }

  function close() {
    if (windowElement.hidden) return;
    windowElement.hidden = true;
    dock.classList.remove("open");
    const launcher = dock.querySelector("[data-open-chat]");
    launcher.setAttribute("aria-expanded", "false");
    opener?.setAttribute("aria-expanded", "false");
    (opener?.isConnected ? opener : launcher).focus();
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open-chat]");
    if (trigger) open(trigger);
    if (event.target.closest("[data-close-chat]")) close();
    const suggestion = event.target.closest("#chatSuggestions button");
    if (suggestion) sendQuestion(suggestion.textContent.trim());
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !windowElement.hidden) {
      event.preventDefault();
      close();
    }
  });

  function setSending(busy) {
    sending = busy;
    input.disabled = busy;
    submit.disabled = busy;
    for (const suggestion of suggestions) suggestion.disabled = busy;
    messages.setAttribute("aria-busy", String(busy));
  }

  async function sendQuestion(question, failedMessage) {
    if (sending || !question) return;
    if (question.length > input.maxLength) {
      addTextMessage(`Câu hỏi tối đa ${input.maxLength} ký tự.`, "assistant error");
      return;
    }
    retryButton?.remove();
    retryButton = undefined;
    if (failedMessage) failedMessage.remove();
    else {
      addTextMessage(question, "user");
      input.value = "";
    }
    setSending(true);
    const loading = addTextMessage("Đang phân tích nhu cầu...", "assistant loading");

    try {
      const payload = await requestChat(question);
      loading.remove();
      addAssistantResponse(payload);
      history.push({role: "user", content: question}, {role: "assistant", content: payload.answer});
      if (history.length > 8) history.splice(0, 2);
    } catch (error) {
      loading.remove();
      const message = addTextMessage(error.message || "Dịch vụ chat chưa sẵn sàng.", "assistant error");
      retryButton = document.createElement("button");
      retryButton.type = "button";
      retryButton.className = "secondary-button chat-retry";
      retryButton.textContent = "Thử lại";
      retryButton.addEventListener("click", () => sendQuestion(question, message));
      message.appendChild(retryButton);
      scrollToLatest();
    } finally {
      setSending(false);
      if (!windowElement.hidden) input.focus();
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendQuestion(input.value.trim());
  });

  return {open, close};
}
