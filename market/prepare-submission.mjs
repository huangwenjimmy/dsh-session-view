#!/usr/bin/env node
/**
 * Generate the awesome-dsh-plugin submission for this plugin.
 *
 * The catalog takes one YAML file per plugin, and its file name must equal the
 * slug the repository URL produces. Typing the same owner/repo in three places
 * (url, name, icon, file name) is where a submission usually goes wrong, so this
 * script derives everything from the two arguments and validates the rules the
 * catalog's CI enforces.
 *
 * Usage:
 *   node market/prepare-submission.mjs <github-owner> <repo>
 *
 * Output (git-ignored):
 *   market/out/<owner>__<repo>.yml   -> copy to data/plugins/ in the catalog repo
 *   market/out/PR.md                 -> PR title and body
 *
 * No dependencies: the file text is generated from constants, so nothing has to
 * be parsed back and no YAML library is needed.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Allowed `category` values, as listed by the catalog's contributing guide. */
const CATEGORIES = new Set([
  'agi', 'ui', 'usage', 'theme', 'model', 'identity', 'session', 'memory', 'tools', 'wsl', 'browser',
  'vision', 'voice', 'docs', 'skill', 'workflow', 'git', 'notify', 'dev', 'security', 'remote', 'market', 'fun',
])

/** The category this plugin belongs to: it searches and organizes sessions. */
const CATEGORY = 'session'

const DESCRIPTION_EN =
  'Session view panel that searches session content by relevance, groups sessions by workspace with open, rename, pin and archive actions, and keeps untouched titles summarized from the conversation.'

const DESCRIPTION_ZH =
  '会话视图面板：按相关度搜索会话内容，按工作区分组管理会话（打开、重命名、固定、归档），并让未手动命名的标题随对话持续总结。'

const [owner, repo] = process.argv.slice(2)
if (owner === undefined || repo === undefined) {
  console.error('usage: node market/prepare-submission.mjs <github-owner> <repo>')
  process.exit(2)
}

const problems = []
const NAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,38})$/
if (!NAME_RE.test(owner)) problems.push(`owner "${owner}" is not a GitHub account name`)
if (!NAME_RE.test(repo)) problems.push(`repo "${repo}" is not a GitHub repository name`)
if (DESCRIPTION_EN.includes('\n')) problems.push('description.en is not a single line')
if (!/[.!?]$/.test(DESCRIPTION_EN)) problems.push('description.en does not end with a period')
if (DESCRIPTION_EN.includes(': ')) problems.push('description.en contains ": " and needs quoting')
if (!CATEGORIES.has(CATEGORY)) problems.push(`category "${CATEGORY}" is not allowed`)
if (problems.length > 0) {
  console.error('submission is not valid:')
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}

const url = `https://github.com/${owner}/${repo}`
const name = `${owner}/${repo}`
const slug = `${owner}__${repo}`
const icon = `https://raw.githubusercontent.com/${owner}/${repo}/main/assets/icon-180.png`

const entry = [
  `url: ${url}`,
  `name: ${name}`,
  `category: ${CATEGORY}`,
  'description:',
  `  en: ${DESCRIPTION_EN}`,
  `  zh: ${DESCRIPTION_ZH}`,
  `icon: ${icon}`,
  '',
].join('\n')

const pr = `# Add ${name} — session view panel with ranked content search

Target: \`github.com/awesome-dsh-plugin/awesome-dsh-plugin\`
New file: \`data/plugins/${slug}.yml\`

## Body

\`\`\`markdown
Adds one entry for \`${name}\` (category \`${CATEGORY}\`).

**What it does**

- Sidebar entry opens a "Session view" panel: relevance-ranked full-text search
  over session content (messages, tool calls, tool results) with highlighted
  snippets and cursor paging.
- Sessions grouped by workspace in one management list: open, rename, pin,
  archive/restore, and regenerate a title.
- Shows where each title came from (typed by the user, model summary, auto
  excerpt, or untitled).
- Ships the composition change that lets an untouched title keep following the
  conversation, instead of naming a session once from its first message.

**Installability**

- \`package.json\` declares \`dsh.bundle.patch\` (\`./cordis.patch.yml\`) and
  \`dsh.client\` (\`platform: web\`); the Host half registers one authenticated
  route under \`/api\`, the Client half registers five slot entries.
- \`engines.dsh: ^0.3.0-rc.2\`, verified against a running 0.3.0-rc.2.
- No build step and no third-party runtime dependencies; the Client half is
  plain \`React.createElement\`.

**Capabilities (for review)**

- reads: session list, session titles, session content through the search index
- writes: title (\`session/rename\`), pin (\`workspace/pinSession\`,
  \`workspace/unpinSession\`), archive (\`workspace/archiveSession\`,
  \`workspace/unarchiveSession\`)
- network: no outbound requests; one same-origin route under \`/api\` serves the panel
- shell / filesystem: none
- cost: the title provider adds up to one model request per eligible prompt, on
  the session's own route

It replaces no shipped UI: every surface is an additive slot registration.
\`\`\`
`

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, 'out')
mkdirSync(outDir, { recursive: true })
const entryPath = join(outDir, `${slug}.yml`)
writeFileSync(entryPath, entry, 'utf8')
writeFileSync(join(outDir, 'PR.md'), pr, 'utf8')

console.log(`entry : ${entryPath}`)
console.log(`pr    : ${join(outDir, 'PR.md')}`)
console.log('')
console.log(`Add it to the catalog repository at data/plugins/${slug}.yml`)
console.log(`Install spec the market will show: dsh plugin --profile web add github:${name}`)
