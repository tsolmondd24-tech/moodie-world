/* ==========================================================================
   MOODIE WORLD — LET IT OUT chat
   ========================================================================== */
(function () {
  const MW = window.MW;
  const root = document.getElementById("chatApp");
  if (!root) return;

  const messagesEl = document.getElementById("chatMessages");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const sendButton = document.getElementById("chatSend");
  const clearButton = document.getElementById("chatClear");
  const saveButton = document.getElementById("chatSave");
  const suggestions = document.getElementById("chatSuggestions");
  let busy = false;

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function removeEmptyState() {
    const empty = document.getElementById("chatEmpty");
    if (empty) empty.remove();
  }

  function makeBubble(role, content) {
    const wrap = document.createElement("div");
    wrap.className = `msg msg-${role}`;
    if (role === "assistant") {
      const avatar = document.createElement("span");
      avatar.className = "msg-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = "✧";
      wrap.appendChild(avatar);
    }
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.textContent = content;
    wrap.appendChild(bubble);
    return wrap;
  }

  function typingBubble() {
    const wrap = document.createElement("div");
    wrap.className = "msg msg-assistant is-typing";
    wrap.innerHTML = `<span class="msg-avatar" aria-hidden="true">✧</span>
      <div class="msg-bubble"><i></i><i></i><i></i></div>`;
    return wrap;
  }

  function noteFor(mode) {
    if (mode === "crisis") {
      return "Яаралтай тусламж шаардлагатай бол 103 руу залгаарай.";
    }
    if (mode === "offline") {
      return "AI холболт идэвхгүй · дотоод дэмжлэгийн хариулт";
    }
    return "";
  }

  function appendMessage(role, content, mode) {
    removeEmptyState();
    const bubble = makeBubble(role, content);
    messagesEl.appendChild(bubble);
    const note = noteFor(mode);
    if (note) {
      const small = document.createElement("div");
      small.className = "msg-note";
      small.textContent = note;
      bubble.appendChild(small);
    }
    scrollToBottom();
    return bubble;
  }

  function setBusy(value) {
    busy = value;
    sendButton.disabled = value;
    input.disabled = value;
    const card = root.querySelector(".chat-card");
    if (card) card.classList.toggle("is-sending", value);
  }

  async function sendMessage(text) {
    const message = (text || "").trim();
    if (!message || busy) return;
    if (message.length > 2000) {
      MW.toast("Мессеж 2000 тэмдэгтээс бага байх ёстой.", "error");
      return;
    }
    appendMessage("user", message);
    input.value = "";
    input.style.height = "auto";
    setBusy(true);
    const typing = typingBubble();
    messagesEl.appendChild(typing);
    scrollToBottom();
    try {
      const result = await MW.api("/api/chat", {
        method: "POST",
        body: { message },
      });
      typing.remove();
      appendMessage("assistant", result.reply, result.mode);
      if (result.mode === "crisis") {
        MW.toast("Хэрэв та хүнд байдалд байгаа бол 103 руу залгаарай.", "info", 6500);
      }
    } catch (error) {
      typing.remove();
      MW.toast(error.message, "error");
    } finally {
      setBusy(false);
      input.focus();
      scrollToBottom();
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input.value);
    }
  });

  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  });

  if (suggestions) {
    suggestions.addEventListener("click", (event) => {
      const chip = event.target.closest("[data-prompt]");
      if (!chip) return;
      input.value = chip.dataset.prompt;
      input.focus();
      input.style.height = "auto";
      input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
    });
  }

  if (clearButton) {
    clearButton.addEventListener("click", async () => {
      const confirmed = await MW.confirm({
        title: "Чатны түүхийг устгах уу?",
        message: "LET IT OUT-ийн бүх мессеж бүрмөсөн устана. Diary-д хадгалсан хэсэг үлдэнэ.",
        confirmText: "Цэвэрлэх",
        danger: true,
      });
      if (!confirmed) return;
      try {
        const result = await MW.api("/api/chat/clear", { method: "POST" });
        messagesEl.innerHTML = `<div class="chat-empty" id="chatEmpty">
          <div class="chat-empty-mark" aria-hidden="true">✧</div>
          <h2>Энд юу ч байж болно.</h2>
          <p>Уур, стресс, гуниг, ганцаардал, сургууль, найзууд — би сонсож байна. Шүүмжлэхгүй.</p>
        </div>`;
        MW.toast(result.message, "success");
        if (saveButton) saveButton.disabled = false;
      } catch (error) {
        MW.toast(error.message, "error");
      }
    });
  }

  if (saveButton) {
    saveButton.addEventListener("click", async () => {
      MW.setLoading(saveButton, true);
      try {
        const result = await MW.api("/api/chat/to-diary", { method: "POST" });
        MW.setCoins(result.coins);
        MW.award(result.awards);
        MW.toast(result.message, "success");
      } catch (error) {
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(saveButton, false);
      }
    });
  }

  scrollToBottom();
})();
