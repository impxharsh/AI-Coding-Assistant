// content.js
(function () {
  const BUTTON_ID = 'ai-help-btn';
  const PANEL_ID = 'ai-chat-panel';
  const AIbtnContainerClass = 'flex flex-wrap items-center gap-x-4 gap-y-2';

  let lastPath = window.location.pathname;
  const chatHistory = {}; // { slug: [{ sender, text }] }

  function isOnProblemPage() {
    return /^\/problems\/[^/]+/.test(window.location.pathname);
  }

  function getProblemSlug() {
    const match = window.location.pathname.match(/^\/problems\/([^/]+)/);
    return match ? match[1] : null;
  }

  // ---------- BUTTON ----------

  function createButton() {
    const btn = document.createElement('button');
    btn.id = BUTTON_ID;
    btn.innerText = 'AI Help';

    Object.assign(btn.style, {
      padding: '8px 16px',
      borderRadius: '50px',
      border: 'none',
      background: '#6c5ce7',
      color: '#fff',
      fontSize: '14px',
      fontWeight: '600',
      fontFamily: 'sans-serif',
      cursor: 'pointer',
      boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
    });

    btn.addEventListener('click', () => togglePanel());

    return btn;
  }

  function injectButton() {
    if (!isOnProblemPage()) return;
    if (document.getElementById(BUTTON_ID)) return;

    const container = document.getElementsByClassName(AIbtnContainerClass)[0];
    if (!container) return;

    const btn = createButton();
    container.insertAdjacentElement('beforeend', btn);
  }

  function removeButton() {
    const btn = document.getElementById(BUTTON_ID);
    if (btn) btn.remove();
  }

  // ---------- PANEL ----------

  function makeDraggable(panel, handle) {
    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    handle.style.cursor = 'move';

    handle.addEventListener('mousedown', (e) => {
      isDragging = true;

      const rect = panel.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;

      panel.style.left = rect.left + 'px';
      panel.style.top = rect.top + 'px';
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';

      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;

      let newLeft = e.clientX - offsetX;
      let newTop = e.clientY - offsetY;

      const maxLeft = window.innerWidth - panel.offsetWidth;
      const maxTop = window.innerHeight - panel.offsetHeight;
      newLeft = Math.max(0, Math.min(newLeft, maxLeft));
      newTop = Math.max(0, Math.min(newTop, maxTop));

      panel.style.left = newLeft + 'px';
      panel.style.top = newTop + 'px';
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  }

  function createPanel() {
    const panel = document.createElement('div');
    panel.id = PANEL_ID;

    Object.assign(panel.style, {
      position: 'fixed',
      bottom: '90px',
      right: '24px',
      width: '320px',
      height: '420px',
      background: '#fff',
      borderRadius: '12px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
      display: 'none',
      flexDirection: 'column',
      overflow: 'hidden',
      zIndex: '999999',
      fontFamily: 'sans-serif',
    });

    const header = document.createElement('div');
    Object.assign(header.style, {
      padding: '12px 16px',
      background: '#6c5ce7',
      color: '#fff',
      fontWeight: '600',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    });
    header.innerText = 'AI Assistant';

    makeDraggable(panel, header);

    const closeBtn = document.createElement('span');
    closeBtn.innerText = '✕';
    closeBtn.style.cursor = 'pointer';
    closeBtn.addEventListener('click', () => togglePanel(false));
    closeBtn.addEventListener('mousedown', (e) => e.stopPropagation());
    header.appendChild(closeBtn);

    const messages = document.createElement('div');
    messages.id = 'ai-chat-messages';
    Object.assign(messages.style, {
      flex: '1',
      padding: '12px',
      overflowY: 'auto',
      fontSize: '14px',
      color: '#333',
    });

    const inputArea = document.createElement('div');
    Object.assign(inputArea.style, {
      display: 'flex',
      borderTop: '1px solid #eee',
      padding: '8px',
    });

    const input = document.createElement('input');
    input.id = 'ai-chat-input';
    input.type = 'text';
    input.placeholder = 'Ask something...';
    Object.assign(input.style, {
      flex: '1',
      border: 'none',
      outline: 'none',
      padding: '8px',
      fontSize: '14px',
    });

    const sendBtn = document.createElement('button');
    sendBtn.innerText = 'Send';
    Object.assign(sendBtn.style, {
      border: 'none',
      background: '#6c5ce7',
      color: '#fff',
      padding: '8px 14px',
      borderRadius: '6px',
      cursor: 'pointer',
    });

    sendBtn.addEventListener('click', () => handleSend());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSend();
    });

    inputArea.appendChild(input);
    inputArea.appendChild(sendBtn);

    panel.appendChild(header);
    panel.appendChild(messages);
    panel.appendChild(inputArea);

    document.body.appendChild(panel);
  }

  // ---------- STORAGE HELPERS ----------

  function loadHistoryForSlug(slug, callback) {
    const storageKey = `chatHistory_${slug}`;

    chrome.storage.local.get(storageKey, (result) => {
      chatHistory[slug] = result[storageKey] || [];
      callback();
    });
  }

  function saveHistoryForSlug(slug) {
    const storageKey = `chatHistory_${slug}`;
    chrome.storage.local.set({ [storageKey]: chatHistory[slug] });
  }

  function handleSend() {
    const slug = getProblemSlug();
    if (!slug) return;

    const input = document.getElementById('ai-chat-input');
    const text = input.value.trim();
    if (!text) return;

    appendMessage(slug, 'user', text);
    input.value = '';

    appendMessage(slug, 'bot', 'Thinking...'); // temporary loading message

    chrome.runtime.sendMessage({ type: 'ASK_AI', text }, (response) => {
      removeLastBotMessage(slug); // remove the "Thinking..." placeholder

      if (response?.success) {
        appendMessage(slug, 'bot', response.reply);
      } else {
        appendMessage(slug, 'bot', 'Error: ' + (response?.error || 'Unknown error'));
      }
    });
  }

  function removeLastBotMessage(slug) {
    const history = chatHistory[slug];
    if (history && history.length && history[history.length - 1].sender === 'bot') {
      history.pop();
      saveHistoryForSlug(slug);
    }
  }

  function appendMessage(slug, sender, text) {
    if (!chatHistory[slug]) chatHistory[slug] = [];
    chatHistory[slug].push({ sender, text });
    renderMessages(slug);
    saveHistoryForSlug(slug);
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.innerText = str;
    return div.innerHTML;
  }

  // to convert the ai response to plain html text
  function markdownToHTML(text) {
    let html = escapeHTML(text);

    // Headers
    html = html.replace(/^### (.*)$/gm, '<h4>$1</h4>');
    html = html.replace(/^## (.*)$/gm, '<h3>$1</h3>');
    html = html.replace(/^# (.*)$/gm, '<h2>$1</h2>');

    // Bold / italic
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code style="background:#f1f1f1;padding:2px 4px;border-radius:4px;">$1</code>');

    // Bullet lists: group consecutive "* " or "- " lines into <ul><li>
    html = html.replace(/(?:^|\n)((?:[*-] .*(?:\n|$))+)/g, (match) => {
      const items = match
        .trim()
        .split('\n')
        .map((line) => `<li>${line.replace(/^[*-]\s+/, '')}</li>`)
        .join('');
      return `<ul style="margin:4px 0;padding-left:20px;">${items}</ul>`;
    });

    // Remaining newlines → line breaks
    html = html.replace(/\n/g, '<br>');

    return html;
  }

  function renderMessages(slug) {
    const messagesEl = document.getElementById('ai-chat-messages');
    if (!messagesEl) return;

    messagesEl.innerHTML = '';

    const history = chatHistory[slug] || [];
    history.forEach(({ sender, text }) => {
      const msg = document.createElement('div');
      msg.style.marginBottom = '8px';
      msg.style.textAlign = sender === 'user' ? 'right' : 'left';

      if (sender === 'bot') {
        msg.innerHTML = markdownToHTML(text); // render formatting
      } else {
        msg.innerText = text; // user input stays as plain text
      }

      messagesEl.appendChild(msg);
    });

    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function togglePanel(forceState) {
    let panel = document.getElementById(PANEL_ID);
    if (!panel) {
      createPanel();
      panel = document.getElementById(PANEL_ID);
    }

    const shouldShow =
      forceState !== undefined ? forceState : panel.style.display === 'none';

    panel.style.display = shouldShow ? 'flex' : 'none';

    if (shouldShow) {
      const slug = getProblemSlug();
      if (!slug) return;

      if (chatHistory[slug] !== undefined) {
        // already loaded this session, render immediately
        renderMessages(slug);
      } else {
        // first time opening for this slug this session — load from storage
        loadHistoryForSlug(slug, () => renderMessages(slug));
      }
    }
  }

  function removePanel() {
    const panel = document.getElementById(PANEL_ID);
    if (panel) panel.remove();
  }

  function closePanelOnNavigate() {
    const panel = document.getElementById(PANEL_ID);
    if (panel) {
      panel.style.display = 'none';
    }
  }

  // ---------- SYNC WITH ROUTE ----------

  function syncWithPage() {
    if (isOnProblemPage()) {
      injectButton();
    } else {
      removeButton();
      removePanel();
    }
  }

  syncWithPage();

  setInterval(() => {
    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      closePanelOnNavigate();
      syncWithPage();
    }
  }, 500);

  const observer = new MutationObserver(() => {
    if (isOnProblemPage() && !document.getElementById(BUTTON_ID)) {
      injectButton();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();