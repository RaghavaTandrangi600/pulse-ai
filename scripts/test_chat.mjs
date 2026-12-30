// Ten-question smoke test for the PULSE AI assistant.
//
//   node scripts/test_chat.mjs                       # free anonymous model, paced to its rate limit
//   GEMINI_API_KEY=... node scripts/test_chat.mjs    # real Gemini, no pacing
//
// It sends the same module the browser uses (frontend/src/lib/aiChat.js), so a
// pass here means the shipped chat path works, not a copy of it.

import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')

const src = await readFile(path.join(root, 'frontend/src/lib/aiChat.js'), 'utf8')
const tmp = path.join('/tmp', `pulse-aiChat-${process.pid}.mjs`)
await writeFile(tmp, src)
const { askModel } = await import(`file://${tmp}`)

const corpus = JSON.parse(await readFile(path.join(root, 'frontend/public/data/articles.json'), 'utf8'))

const STOP = new Set(('what which who when where why how should could would will does did the and for with from about into ' +
  'over under than then that this these those they them their there here you your our its is are was were be been not now ' +
  'just also very much many more most some any all can may might must tell give show me my week today latest news update ' +
  'updates happening happened going on in at to of a an or but if so such as by explain').split(/\s+/))

function rank(question) {
  const terms = [...new Set((question.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)))]
  return corpus
    .map((a) => {
      const title = (a.title || '').toLowerCase()
      const topics = (a.topics || []).join(' ').toLowerCase()
      const desc = (a.description || '').toLowerCase()
      const body = (a.body || '').toLowerCase()
      let score = 0
      terms.forEach((t) => {
        if (title.includes(t)) score += 6
        if (topics.includes(t)) score += 3
        if (desc.includes(t)) score += 2
        if (body.includes(t)) score += 1
      })
      return { a, score }
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 4)
    .map((x) => x.a)
}

const QUESTIONS = [
  'Write a Python function that reverses a linked list and give its time complexity.',
  'Explain the difference between TCP and UDP.',
  'What is the Krebs cycle and why does it matter?',
  'Who wrote the Indian national anthem and when?',
  'How do I solve a quadratic equation? Give the formula.',
  'What happened with Gemini this week?',
  'Explain Big-O notation with one example.',
  'Why is the sky blue?',
  'What is the capital of Australia?',
  'Summarise the cybersecurity stories in the feed.'
]

const key = (process.env.GEMINI_API_KEY || '').trim()
const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
const gap = key ? 0 : 46000 // the free anonymous model allows one answer every 45s

const only = (process.argv.find((a) => a.startsWith('--only=')) || '').replace('--only=', '')
const picked = only ? only.split(',').map((n) => Number(n) - 1) : QUESTIONS.map((_, i) => i)

const answers = []
for (const i of picked) {
  const question = QUESTIONS[i]
  const articles = rank(question)
  const started = Date.now()
  try {
    let res
    for (let attempt = 1; ; attempt += 1) {
      try {
        res = await askModel({ question, history: [], articles, key, model })
        break
      } catch (e) {
        const retryable = e.code === 'rate_limited' || e.code === 'upstream' || e.code === 'network'
        if (!retryable || attempt >= 3) throw e
        console.log(`  (${e.code}, waiting 47s and retrying)`)
        await new Promise((r) => setTimeout(r, 47000))
      }
    }
    answers.push(res.answer)
    console.log(`\n[${i + 1}/${QUESTIONS.length}] ${question}`)
    console.log(`engine: ${res.engine} | feed articles used: ${articles.length} | ${Date.now() - started} ms`)
    console.log(res.answer.replace(/\s+/g, ' ').trim())
  } catch (e) {
    answers.push(`ERROR ${e.message}`)
    console.log(`\n[${i + 1}/${QUESTIONS.length}] ${question}`)
    console.log(`FAILED (${e.code || 'error'}): ${e.message}`)
  }
  if (i !== picked[picked.length - 1] && gap) await new Promise((r) => setTimeout(r, gap))
}

if (only) process.exit(answers.some((a) => a.startsWith('ERROR ')) ? 1 : 0)

const bag = (t) => new Set(t.toLowerCase().match(/[a-z0-9]{4,}/g) || [])
const overlap = (a, b) => {
  const A = bag(a)
  const B = bag(b)
  if (!A.size || !B.size) return 0
  let hit = 0
  A.forEach((w) => { if (B.has(w)) hit += 1 })
  return hit / Math.min(A.size, B.size)
}

let repeats = 0
for (let i = 0; i < answers.length; i += 1) {
  for (let j = i + 1; j < answers.length; j += 1) {
    if (overlap(answers[i], answers[j]) > 0.8) {
      repeats += 1
      console.log(`\nREPEAT: answers ${i + 1} and ${j + 1} are near-identical`)
    }
  }
}
const failures = answers.filter((a) => a.startsWith('ERROR ')).length
console.log(`\n${QUESTIONS.length - failures}/${QUESTIONS.length} answered, ${repeats} near-identical pair(s)`)
process.exit(failures || repeats ? 1 : 0)
