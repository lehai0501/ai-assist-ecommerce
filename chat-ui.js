const MAX_QUESTION_LENGTH = 300;
const MAX_HISTORY_ITEMS = 8;

const money = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value ?? 0);

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

function resolveRealProductId(item) {
  const candidateId = String(item?.productId ?? item?.id ?? "").trim();
  const catalog = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
  if (!catalog.length) return candidateId;

  const exactMatch = catalog.find(
    (product) => String(product.id) === candidateId,
  );
  if (exactMatch) return String(exactMatch.id);

  if (item?.name) {
    const normalizedName = String(item.name).trim().toLowerCase();
    const nameMatch = catalog.find(
      (product) =>
        String(product.name ?? "")
          .trim()
          .toLowerCase() === normalizedName,
    );
    if (nameMatch) return String(nameMatch.id);
  }

  return candidateId;
}

export function createChatController({
  productId = null,
  contextText = "RAG từ catalog demo",
} = {}) {
  const windowElement = document.querySelector("#chatWindow");
  const dock = document.querySelector("#chatDock");
  const messages = document.querySelector("#chatMessages");
  const form = document.querySelector("#chatForm");
  const input = document.querySelector("#chatInput");
  const submit = form?.querySelector("button[type='submit']");
  const context = document.querySelector("#chatContext");
  const suggestionsContainer = document.querySelector("#chatSuggestions");
  const history = [];

  let isSending = false;
  let lastTriggerElement = null;

  if (!windowElement || !dock || !messages || !form || !input || !submit) {
    return { open() {}, close() {} };
  }

  if (context) context.textContent = contextText;

  function syncOpenButtonsExpanded(isOpen) {
    document.querySelectorAll("[data-open-chat]").forEach((button) => {
      button.setAttribute("aria-expanded", String(isOpen));
    });
  }

  function setBusyState(busy) {
    isSending = busy;
    input.disabled = busy;
    submit.disabled = busy;
    messages.setAttribute("aria-busy", String(busy));

    if (suggestionsContainer) {
      suggestionsContainer.querySelectorAll("button").forEach((button) => {
        button.disabled = busy;
      });
    }

    messages.querySelectorAll("[data-retry-chat]").forEach((button) => {
      button.disabled = busy;
    });
  }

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

  function renderRecommendationCard(item) {
    const targetId = resolveRealProductId(item);
    const href = targetId
      ? `product.html?id=${encodeURIComponent(targetId)}`
      : "index.html#catalog";

    return `
      <article class="chat-product-card" data-product-id="${escapeHtml(targetId)}">
        <div class="chat-product-heading">
          <strong>${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(item.availability || "Còn hàng")}</span>
        </div>
        <div class="chat-product-meta">
          <span>${money(item.price)}</span>
          <span>${escapeHtml(item.duration)}</span>
          <span>BH ${escapeHtml(item.warranty)}</span>
        </div>
        <p>${escapeHtml(item.reason)}</p>
        <a class="chat-product-link" href="${href}">Xem chi tiết →</a>
      </article>
    `;
  }

  function addAssistantResponse(payload) {
    const needsClarification = Boolean(payload?.needsClarification);
    // [YÊU CẦU 2] Nếu cần hỏi thêm (needsClarification: true), TUYỆT ĐỐI KHÔNG hiển thị card sản phẩm rác/cũ
    const recommendations = needsClarification
      ? []
      : Array.isArray(payload?.recommendations)
        ? payload.recommendations
        : [];
    const followUps = Array.isArray(payload?.followUpQuestions)
      ? payload.followUpQuestions
      : Array.isArray(payload?.suggestions)
        ? payload.suggestions
        : [];

    const node = document.createElement("div");
    node.className = `chat-message assistant chat-response${needsClarification ? " is-clarification" : ""}`;

    const clarifyBadge = needsClarification
      ? `<div class="chat-clarify-banner"><span>?</span><strong>Cần làm rõ nhu cầu</strong></div>`
      : "";

    const followUpButtons =
      needsClarification && followUps.length
        ? `<div class="chat-clarify-actions">${followUps
            .map(
              (item) => `
          <button type="button" class="chat-clarify-chip" data-clarify-option="${escapeHtml(item)}">${escapeHtml(item)}</button>
        `,
            )
            .join("")}</div>`
        : "";

    const cards = recommendations.map(renderRecommendationCard).join("");

    node.innerHTML = `
      <div class="chat-answer${needsClarification ? " clarification" : ""}">
        ${clarifyBadge}
        <p>${escapeHtml(payload?.answer || "Mình cần thêm thông tin để tư vấn chính xác hơn.")}</p>
        ${followUpButtons}
      </div>
      ${cards}
    `;

    messages.appendChild(node);
    scrollToLatest();
  }

  // [YÊU CẦU 3] Thêm nút thử lại khi backend lỗi
  function addErrorMessage(errorMessage, failedQuestion) {
    const node = document.createElement("div");
    node.className = "chat-message assistant error";
    node.innerHTML = `
      <p class="chat-error-text">Không thể kết nối backend: ${escapeHtml(errorMessage)}</p>
      <button type="button" class="chat-retry-button" data-retry-chat>Thử lại</button>
    `;
    node.dataset.retryQuestion = failedQuestion;
    messages.appendChild(node);
    scrollToLatest();
    return node;
  }

  async function requestChat(question) {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        productId,
        history: history.slice(-MAX_HISTORY_ITEMS), // [YÊU CẦU 1] Gửi lịch sử hội thoại cho câu hỏi tiếp nối
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new Error(payload.error || "Backend chưa sẵn sàng.");
    return payload;
  }

  async function sendQuestion(
    rawQuestion,
    { appendUserBubble = true, errorNodeToRemove = null } = {},
  ) {
    if (isSending) return; // [YÊU CẦU 4] Ngăn gửi liên tiếp

    const question = String(rawQuestion ?? "").trim();
    if (!question) return;

    if (question.length > MAX_QUESTION_LENGTH) {
      addTextMessage(
        `Câu hỏi quá dài (${question.length}/${MAX_QUESTION_LENGTH} ký tự). Bạn vui lòng tóm tắt ngắn gọn hơn nhé.`,
        "assistant warning",
      );
      input.focus();
      return;
    }

    if (errorNodeToRemove) {
      errorNodeToRemove.remove();
    }

    if (appendUserBubble) {
      addTextMessage(question, "user");
      input.value = "";
    }

    setBusyState(true);
    const loading = addTextMessage(
      "Đang phân tích nhu cầu...",
      "assistant loading",
    );

    try {
      const payload = await requestChat(question);
      loading.remove();
      addAssistantResponse(payload);

      // [YÊU CẦU 1] Lưu vào lịch sử hội thoại phiên làm việc
      history.push(
        { role: "user", content: question },
        {
          role: "assistant",
          content: String(payload?.answer || ""),
          needsClarification: Boolean(payload?.needsClarification),
        },
      );
    } catch (error) {
      loading.remove();
      addErrorMessage(error.message || "Lỗi kết nối máy chủ.", question);
    } finally {
      setBusyState(false);
      if (!windowElement.hidden) {
        input.focus();
      }
    }
  }

  function open(triggerElement = null) {
    if (triggerElement instanceof HTMLElement) {
      lastTriggerElement = triggerElement;
    } else if (
      document.activeElement instanceof HTMLElement &&
      !windowElement.contains(document.activeElement)
    ) {
      lastTriggerElement = document.activeElement;
    }

    windowElement.hidden = false;
    dock.classList.add("open");
    syncOpenButtonsExpanded(true);
    input.focus();
  }

  function close() {
    if (windowElement.hidden) return;
    windowElement.hidden = true;
    dock.classList.remove("open");
    syncOpenButtonsExpanded(false);

    const fallbackTrigger =
      dock.querySelector("[data-open-chat]") ||
      document.querySelector("[data-open-chat]");
    const targetToFocus =
      lastTriggerElement && document.contains(lastTriggerElement)
        ? lastTriggerElement
        : fallbackTrigger;

    targetToFocus?.focus();
  }

  document.addEventListener("click", (event) => {
    const openTrigger = event.target.closest("[data-open-chat]");
    if (openTrigger) {
      open(openTrigger);
      return;
    }

    if (event.target.closest("[data-close-chat]")) {
      close();
      return;
    }

    const suggestion = event.target.closest(".chat-suggestions button");
    if (suggestion) {
      if (isSending) return;
      open();
      sendQuestion(suggestion.textContent.trim());
      return;
    }

    const clarifyChip = event.target.closest("[data-clarify-option]");
    if (clarifyChip) {
      if (isSending) return;
      sendQuestion(clarifyChip.getAttribute("data-clarify-option"));
      return;
    }

    const retryButton = event.target.closest("[data-retry-chat]");
    if (retryButton) {
      if (isSending) return;
      const errorNode = retryButton.closest(".chat-message.error");
      const retryQuestion = errorNode?.dataset.retryQuestion;
      if (retryQuestion) {
        sendQuestion(retryQuestion, {
          appendUserBubble: false,
          errorNodeToRemove: errorNode,
        });
      }
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !windowElement.hidden) {
      event.preventDefault();
      close();
    }
  });

  input.addEventListener("keydown", (event) => {
    // [YÊU CẦU 4] Xử lý phím Enter và chống kẹt bộ gõ tiếng Việt (isComposing)
    if (event.key === "Enter" && !event.shiftKey) {
      if (event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!isSending) {
        form.requestSubmit();
      }
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await sendQuestion(input.value);
  });

  return { open, close };
}
