// PULSE AI model client.
//
// The assistant asks a real language model. Nothing here is templated: when the
// model cannot answer, an AIError is thrown so the UI can show the failure,
// instead of dressing a canned reply up as an AI answer.
//
// Configuration is passed in (key, model), so the same module runs in the
// browser build and in scripts/test_chat.mjs under Node.

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
const POLLINATIONS_ENDPOINT = 'https://text.pollinations.ai/openai'

export class AIError extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'AIError'
    this.code = code || 'ai_error'
  }
}

export const SYSTEM_PROMPT = [
  'You are PULSE AI, the assistant inside a technology news dashboard.',
  'Answer the question the user just asked, on its own merits.',
  'Every question is independent: never repeat, reuse or paraphrase an earlier answer, even when an earlier turn looks similar.',
  'The feed articles supplied below are context, not the subject. Cite them as [1], [2] only when they really help answer this question; ignore them when they do not.',
  "If the feed does not cover the question - coding, maths, education, science, general knowledge, anything else - answer it from your own knowledge, correctly and helpfully, and add one short clause saying it comes from general knowledge rather than today's feed.",
  'Be concise: at most 120 words, plain language, no hype, no filler.'
].join(' ')

export function buildConversation(question, history = [], articles = []) {
  const feed = articles.length
    ? 'Feed articles for this question:\n\n' +
      articles
        .map(
          (a, i) =>
            `[${i + 1}] ${a.title} (${a.source})\n${(a.summary || a.description || a.body || '').slice(0, 600)}`
        )
        .join('\n\n')
    : 'No article in the feed is relevant to this question.'
  const turns = (history || [])
    .filter((m) => m && typeof m.text === 'string' && m.text.trim() && (m.role === 'user' || m.role === 'ai'))
    .slice(-6)
    .map((m) => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text.trim().slice(0, 1200) }))
  while (turns.length && turns[0].role === 'model') turns.shift()
  return { system: `${SYSTEM_PROMPT}\n\n${feed}`, turns, question: String(question || '').trim() }
}

function geminiMessage(status, raw) {
  let detail = ''
  try {
    detail = JSON.parse(raw)?.error?.message || ''
  } catch (e) {
    detail = ''
  }
  if (status === 400 && /api key/i.test(detail)) return ['Gemini rejected the API key. Connect a valid key and ask again.', 'bad_key']
  if (status === 403) return ['Gemini refused this key (403). It may be restricted to other sites or APIs.', 'bad_key']
  if (status === 429) return ['Gemini is rate limiting this key right now. Wait a few seconds and ask again.', 'rate_limited']
  if (status === 404) return ['The configured Gemini model is not available to this key.', 'bad_model']
  return [`Gemini returned ${status}${detail ? ': ' + detail.slice(0, 160) : ''}.`, 'upstream']
}

async function callGemini({ system, turns, question, key, model, signal }) {
  const contents = turns
    .map((t) => ({ role: t.role, parts: [{ text: t.text }] }))
    .concat([{ role: 'user', parts: [{ text: question }] }])
  let res
  try {
    res = await fetch(`${GEMINI_ENDPOINT}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.6, maxOutputTokens: 800 }
      }),
      signal
    })
  } catch (e) {
    throw new AIError('Could not reach Gemini. Check the connection and ask again.', 'network')
  }
  const raw = await res.text()
  if (!res.ok) {
    const [message, code] = geminiMessage(res.status, raw)
    throw new AIError(message, code)
  }
  let data
  try {
    data = JSON.parse(raw)
  } catch (e) {
    throw new AIError('Gemini sent a reply that could not be read.', 'bad_response')
  }
  const answer = (data?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim()
  if (!answer) {
    const blocked = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason
    throw new AIError(
      blocked ? `Gemini did not answer this question (${blocked}). Try rephrasing it.` : 'Gemini returned an empty answer.',
      'empty_answer'
    )
  }
  return answer
}

function pollinationsMessage(status, raw) {
  if (status === 402 || status === 429 || /FREE_LIMIT|rate limit/i.test(raw)) {
    return [
      'The free anonymous AI service is rate limited to one answer every 45 seconds. Connect a free Gemini key to remove the limit.',
      'rate_limited'
    ]
  }
  return [`The free AI service returned ${status}. Try again in a moment.`, 'upstream']
}

async function callPollinations({ system, turns, question, signal }) {
  const messages = [{ role: 'system', content: system }]
    .concat(turns.map((t) => ({ role: t.role === 'model' ? 'assistant' : 'user', content: t.text })))
    .concat([{ role: 'user', content: question }])
  let res
  try {
    res = await fetch(POLLINATIONS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai', messages, referrer: 'pulse-ai' }),
      signal
    })
  } catch (e) {
    throw new AIError('Could not reach the AI service. Check the connection and ask again.', 'network')
  }
  const raw = await res.text()
  if (!res.ok) {
    const [message, code] = pollinationsMessage(res.status, raw)
    throw new AIError(message, code)
  }
  let answer = ''
  try {
    answer = (JSON.parse(raw)?.choices?.[0]?.message?.content || '').trim()
  } catch (e) {
    answer = raw.trim()
  }
  if (!answer) throw new AIError('The AI service returned an empty answer.', 'empty_answer')
  return answer
}

export async function askModel({
  question,
  history = [],
  articles = [],
  key = '',
  model = 'gemini-2.5-flash',
  signal
} = {}) {
  const q = String(question || '').trim()
  if (!q) throw new AIError('No question was sent.', 'empty')
  const conv = buildConversation(q, history, articles)
  if (key) return { answer: await callGemini({ ...conv, key, model, signal }), engine: `gemini:${model}` }
  return { answer: await callPollinations({ ...conv, signal }), engine: 'pollinations' }
}
