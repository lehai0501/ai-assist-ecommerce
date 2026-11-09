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
  const history = [];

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
    const cards = (payload.recommendations || []).map((item) => `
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

    node.innerHTML = `<p class="chat-answer">${escapeHtml(payload.answer)}</p>${cards}`;
    messages.appendChild(node);
    scrollToLatest();
  }

  async function requestChat(question) {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({question, productId, history: history.slice(-8)})
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Backend chưa sẵn sàng.");
    return payload;
  }

  function open() {
    windowElement.hidden = false;
    dock.classList.add("open");
    input.focus();
  }

  function close() {
    windowElement.hidden = true;
    dock.classList.remove("open");
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-chat]")) open();
    if (event.target.closest("[data-close-chat]")) close();
    const suggestion = event.target.closest(".chat-suggestions button");
    if (suggestion) {
      input.value = suggestion.textContent.trim();
      form.requestSubmit();
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;

    addTextMessage(question, "user");
    input.value = "";
    input.disabled = true;
    submit.disabled = true;
    const loading = addTextMessage("Đang phân tích nhu cầu...", "assistant loading");

    try {
      const payload = await requestChat(question);
      loading.remove();
      addAssistantResponse(payload);
      history.push({role: "user", content: question}, {role: "assistant", content: payload.answer});
    } catch (error) {
      loading.remove();
      addTextMessage(`Không thể kết nối backend: ${error.message}`, "assistant error");
    } finally {
      input.disabled = false;
      submit.disabled = false;
      input.focus();
    }
  });

  return {open, close};
}
