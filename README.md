# AI Coding Assistant — Chrome Extension for maang.in

A Chrome extension that adds an AI-powered chat assistant directly into the [maang.in](https://maang.in) coding practice platform. Get contextual help on coding problems without leaving the page.

## Features

- **Inline "AI Help" button** — injected directly into the problem page's toolbar, only visible on problem pages (`/problems/...`)
- **Draggable chat panel** — open, close, and reposition the chat window anywhere on screen
- **Per-problem chat history** — each problem maintains its own separate conversation, so switching problems doesn't mix up your chats
- **Persistent storage** — chat history is saved via `chrome.storage.local` and survives page refreshes
- **AI-powered responses** — powered by Google's Gemini API, with responses rendered in clean, formatted Markdown (headers, bold text, bullet points, inline code)
- **SPA-aware routing** — since maang.in is a single-page React app, the extension detects client-side route changes (not just full page loads) to correctly show/hide the button and panel, and to load the right chat history per problem

## How It Works

| File | Responsibility |
|---|---|
| `content.js` | Injected into maang.in pages. Detects problem pages, injects the AI Help button, renders the draggable chat panel, manages per-problem chat history, and sends user questions to the background script. |
| `background.js` | Service worker that holds the API call logic. Receives questions from `content.js` via `chrome.runtime.sendMessage`, calls the Gemini API using the stored key, and returns the response. |
| `popup.html` / `popup.js` / `popup.css` | Extension popup UI for entering and saving your own Gemini API key, stored securely in `chrome.storage.local`. |
| `manifest.json` | Extension configuration — permissions, content script matching, popup, and icons. |

### Why a background script handles the API call

The Gemini API key is never bundled into `content.js` or any script injected into the page. Instead:

```
content.js  →  chrome.runtime.sendMessage  →  background.js  →  Gemini API
```

This keeps the API key out of page-injected code and centralizes all network calls in the extension's service worker.

## Setup

1. Clone this repository.
2. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/).
3. Load the extension in Chrome:
   - Go to `chrome://extensions`
   - Enable **Developer mode** (top right)
   - Click **Load unpacked** and select this project's folder
4. Click the extension icon in your toolbar, paste your Gemini API key, and click **Save**.
5. Visit any problem page on maang.in (e.g., `maang.in/problems/...`) — the **AI Help** button should appear in the toolbar.

## Usage

- Click **AI Help** on any problem page to open the chat panel.
- Type a question and hit Enter or click **Send**.
- Drag the panel by its header to reposition it.
- Close the panel using the **✕** button — your conversation for that problem is saved and will reload the next time you open the chat on the same problem.
- Switching to a different problem automatically closes the panel; reopening it loads that problem's own chat history.

## Current Limitations / Roadmap

This is an actively evolving MVP. Known limitations and planned improvements:

- [ ] **Problem context isn't sent to the AI yet** — currently only the user's typed question is sent to Gemini, without the actual problem title/description. Planned: scrape problem context from the page for more relevant answers.
- [ ] **LaTeX math notation isn't rendered** — currently sidestepped by instructing Gemini to avoid LaTeX formatting in responses.
- [ ] **UI polish** — button/panel styling and positioning are functional but not final.
- [ ] **Numbered list support** in the Markdown renderer (bullet lists are supported; numbered lists are not yet).

## Tech Stack

- Vanilla JavaScript (no frameworks)
- Chrome Extensions Manifest V3
- Google Gemini API

## Contributing

This is currently a personal/learning project. Feel free to open an issue or fork it if you'd like to extend it.

## License

Add your preferred license here (e.g., MIT).