const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-1.5-flash-001'];

/**
 * Sends a prompt to Gemini and returns the response text.
 * @param {string} apiKey
 * @param {string} systemPrompt
 * @param {Array<{role:'user'|'model', text: string}>} history
 * @param {string} userMessage
 * @returns {Promise<string>}
 */
export async function askGemini(apiKey, systemPrompt, history, userMessage) {
  if (!apiKey) {
    throw new Error('No Gemini API key found. Add one in RepoLens settings.');
  }

  const contents = [
    {
      role: 'user',
      parts: [{ text: systemPrompt }],
    },
    {
      role: 'model',
      parts: [{ text: "Understood. I have read the repository structure and files." }],
    },
    ...history.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  let response = null;
  let lastErrorText = '';

  for (const model of MODELS) {
    const url = `${GEMINI_BASE}/${model}:generateContent?key=${apiKey}`;
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048,
          topP: 0.9,
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
        ],
      }),
    });

    if (response.ok) {
      break;
    }

    const text = await response.text();
    lastErrorText = text;
    const missingModel = response.status === 404 && text.includes('not found for API version');
    if (!missingModel) {
      break;
    }
  }

  if (!response || !response.ok) {
    let err = {};
    if (lastErrorText) {
      try {
        err = JSON.parse(lastErrorText);
      } catch {
        err = {};
      }
    } else {
      err = await response.json().catch(() => ({}));
    }
    const msg = err?.error?.message || `Gemini API error (${response.status})`;

    if (response.status === 400 && msg.includes('API_KEY')) {
      throw new Error('Invalid Gemini API key. Check your key in RepoLens settings.');
    }
    if (response.status === 429) {
      throw new Error('Gemini rate limit hit. Wait a minute and try again.');
    }
    throw new Error(msg);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned an empty response. Try rephrasing your question.');
  }

  return text;
}
