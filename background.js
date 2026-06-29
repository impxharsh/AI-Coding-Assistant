// background.js
const GEMINI_MODEL = 'gemini-3.5-flash';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'ASK_AI') {
    handleAIRequest(message.text)
      .then((reply) => sendResponse({ success: true, reply }))
      .catch((err) => sendResponse({ success: false, error: err.message }));

    return true;
  }
});

async function getApiKey() {
  const result = await chrome.storage.local.get('geminiApiKey');
  if (!result.geminiApiKey) {
    throw new Error('No API key set. Please add your Gemini API key in the extension options.');
  }
  return result.geminiApiKey;
}

async function handleAIRequest(userText) {
  const apiKey = await getApiKey();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `Answer the following clearly using plain Markdown (headers, bold, bullet points, inline code) but do NOT use LaTeX or $ math notation — write math expressions in plain text instead (e.g., N^3, not $N^3$).\n\nUser question: ${userText}`,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${errBody}`);
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!reply) {
    throw new Error('No response text returned from Gemini');
  }

  return reply;
}