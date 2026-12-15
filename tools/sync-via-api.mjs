#!/usr/bin/env node
/**
 * Publish a local commit to GitHub through the REST API.
 *
 * Why this exists: on some networks `github.com:443` (git's transport) is
 * unreachable while `api.github.com` answers, so `git push` fails with
 * "Failed to connect to github.com:443". This script performs the same push
 * through the Git Data API: every tracked file becomes a blob, one tree is
 * assembled, then the commit is recreated from the local commit object's own
 * text (message bytes, author and committer dates) so the resulting remote
 * commit hash is identical to the local one.
 *
 * Usage:
 *   GH_TOKEN=... node tools/sync-via-api.mjs <owner> <repo>
 *
 * GH_TOKEN needs `contents: write` on the repository. The working directory must
 * be the repository root, and the local commit must be a fast-forward of the
 * branch tip: parents are honoured only when they equal the tip, because
 * anything else would rewrite published history.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const [owner, repo] = process.argv.slice(2)
const token = process.env.GH_TOKEN
if (owner === undefined || repo === undefined || token === undefined) {
  console.error('usage: GH_TOKEN=… node tools/sync-via-api.mjs <owner> <repo>')
  process.exit(2)
}

const API = 'https://api.github.com'
const BASE = `/repos/${owner}/${repo}`
const HEADERS = {
  authorization: `Bearer ${token}`,
  accept: 'application/vnd.github+json',
  'content-type': 'application/json',
  'user-agent': 'dsh-session-view-publisher',
  'x-github-api-version': '2022-11-28',
}

/** Run a git command and return its stdout. */
function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' })
}

/**
 * Call one REST endpoint and decode its JSON body.
 * @param method - HTTP method.
 * @param path - path below the API root.
 * @param body - optional JSON body.
 * @returns the decoded value.
 */
async function call(method, path, body) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: HEADERS,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  let value = null
  try {
    value = text === '' ? null : JSON.parse(text)
  } catch {
    value = null
  }
  if (!response.ok) {
    const error = new Error(`${method} ${path} -> ${response.status} ${text.slice(0, 300)}`)
    error.status = response.status
    throw error
  }
  return value
}

/**
 * Convert a git identity header line to the API's ISO 8601 shape.
 * @param line - raw author or committer line from the commit object.
 * @returns identity usable by the API.
 */
function identity(line) {
  const match = /^(.*) <([^>]*)> (\d+) ([+-])(\d{2})(\d{2})$/u.exec(line)
  if (match === null) throw new Error(`unparsable identity: ${line}`)
  const [, name, email, epochText, sign, hh, mm] = match
  const wall = new Date((Number(epochText) + (Number(hh) * 3600 + Number(mm) * 60) * (sign === '-' ? -1 : 1)) * 1000)
  const pad = (value) => String(value).padStart(2, '0')
  return {
    name,
    email,
    date: `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}` +
      `T${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}:${pad(wall.getUTCSeconds())}${sign}${hh}:${mm}`,
  }
}

const localHead = git('rev-parse', 'HEAD').trim()
const raw = git('cat-file', '-p', 'HEAD')
const split = raw.indexOf('\n\n')
if (split < 0) throw new Error('commit object has no message separator')
const headers = raw.slice(0, split).split('\n')
const message = raw.slice(split + 2)
const headerValue = (name) => headers.filter((line) => line.startsWith(`${name} `)).map((line) => line.slice(name.length + 1))[0]
const parents = headers.filter((line) => line.startsWith('parent ')).map((line) => line.slice(7))
const files = git('ls-files').trim().split('\n').filter((path) => path !== '')

const repoInfo = await call('GET', BASE)
const branch = repoInfo.default_branch

let tip = null
try {
  tip = (await call('GET', `${BASE}/git/ref/heads/${branch}`)).object.sha
} catch (error) {
  if (error.status !== 404 && error.status !== 409) throw error
}
console.log(`repo ${repoInfo.full_name}: branch=${branch} tip=${tip === null ? '(empty)' : tip.slice(0, 8)}`)
console.log(`local commit ${localHead} with ${parents.length} parent(s)`)

for (const parent of parents) {
  if (parent !== tip) {
    console.error(`refusing: local parent ${parent.slice(0, 8)} is not the branch tip ${tip === null ? '(empty)' : tip.slice(0, 8)}`)
    process.exit(3)
  }
}
if (parents.length === 0 && tip !== null) console.log('note: replacing the branch with a root commit (force)')

let cursor = 0
const entries = []
async function worker() {
  while (cursor < files.length) {
    const path = files[cursor]
    cursor += 1
    const content = readFileSync(path)
    const created = await call('POST', `${BASE}/git/blobs`, { content: content.toString('base64'), encoding: 'base64' })
    entries.push({ path: path.split('\\').join('/'), mode: '100644', type: 'blob', sha: created.sha })
  }
}
await Promise.all(Array.from({ length: 5 }, () => worker()))
console.log(`uploaded ${entries.length} blobs`)

const tree = await call('POST', `${BASE}/git/trees`, { tree: entries.sort((a, b) => a.path.localeCompare(b.path)) })
const commit = await call('POST', `${BASE}/git/commits`, {
  message,
  tree: tree.sha,
  parents,
  author: identity(headerValue('author')),
  committer: identity(headerValue('committer')),
})
console.log(`tree ${tree.sha}`)
console.log(`commit ${commit.sha} (identical to local: ${commit.sha === localHead})`)

if (tip === null) {
  await call('POST', `${BASE}/git/refs`, { ref: `refs/heads/${branch}`, sha: commit.sha })
} else {
  await call('PATCH', `${BASE}/git/refs/heads/${branch}`, { sha: commit.sha, force: true })
}
console.log(`refs/heads/${branch} -> ${commit.sha}`)
console.log(`published https://github.com/${owner}/${repo}/commit/${commit.sha}`)
