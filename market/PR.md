# PR: add <owner>/<repo>

提交对象：`github.com/awesome-dsh-plugin/awesome-dsh-plugin`
新增文件：`data/plugins/<owner>__<repo>.yml`

## 标题

`Add <owner>/<repo> — session view panel with ranked content search`

## 正文（可直接粘贴）

```markdown
Adds one entry for `<owner>/<repo>` (category `session`).

**What it does**

- Sidebar entry opens a "Session view" panel: relevance-ranked full-text search
  over session content (messages, tool calls, tool results) with highlighted
  snippets and cursor paging.
- Sessions grouped by workspace in one management list: open, rename, pin,
  archive/restore, and regenerate a title.
- Shows where each title came from (typed by the user, model summary, auto
  excerpt, or untitled).
- Ships the composition change that makes an untouched title keep following the
  conversation (all-prompts title provider), instead of naming a session once
  from its first message.

**Installability**

- `package.json` declares `dsh.bundle.patch` (`./cordis.patch.yml`) and
  `dsh.client` (`platform: web`); the Host half registers one authenticated
  route on `/api`, the Client half registers five slot entries.
- `engines.dsh: ^0.3.0-rc.2`, verified against a running 0.3.0-rc.2.
- No build step, no third-party runtime dependencies; the Client half is plain
  `React.createElement`.

**Capabilities (for review)**

- reads: session list, session titles, session content through the search index
- writes: session title (`session/rename`), pin state (`workspace/pinSession`,
  `workspace/unpinSession`), archive state (`workspace/archiveSession`,
  `workspace/unarchiveSession`)
- network: none outbound; one same-origin HTTP route under `/api` for the panel
- shell / filesystem: none
- cost: the title provider adds up to one model request per eligible prompt,
  on the session's own route

It does not replace or patch any shipped UI: every surface is an additive slot
registration.
```

## 自查记录

- [x] `package.json` 声明 `dsh.bundle.patch` 与 `dsh.client`（`platform: web`）
- [x] `cordis.patch.yml` 存在，只做三件事（开全文检索 / 换标题 provider / 插入自身行）
- [x] `engines.dsh: ^0.3.0-rc.2`，与实测运行版本一致
- [x] 条目文件名与 `url` 推导的 slug 一致（`<owner>__<repo>.yml`）
- [x] `category: session` 属于允许取值
- [x] `description.en` 单行、非空、无 `: `（不含冒号+空格，无需引号）
- [x] `icon` 为 GitHub 托管的位图（`assets/icon-180.png`，180×180 PNG）
- [x] 条目 YAML 内无注释
