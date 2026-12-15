window.__ModuleLoader__.load({
  id: '@local/dsh-session-view',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace this plugin owns. */
    const NS = 'session-view'
    /** Sidebar row id; the same id keys the `main` panel. */
    const PANEL_ID = 'session-view'
    /**
     * Authenticated Host route registered by this bundle's Host half. The page
     * may be served from a sub-path, where a leading slash escapes the
     * deployment, so the document-relative spelling is tried first and the
     * absolute one is kept as the fallback.
     */
    const API_CANDIDATES = ['api/session-view', '/api/session-view']
    /** Matches the sidebar search cadence, so the two searches feel alike. */
    const SEARCH_DEBOUNCE_MS = 250
    /** Provenance is a slow-moving fact; one fold per session per minute is enough. */
    const TITLE_TTL_MS = 60000
    /** Rendered page size for the view's own list. */
    const SEARCH_PAGE_SIZE = 20
    /** How long a success notice stays on screen. */
    const NOTICE_TTL_MS = 3000

    // ---------------------------------------------------------------------
    // Copy
    // ---------------------------------------------------------------------

    const zh = {
      'panel.label': '会话视图',
      'panel.title': '会话视图',
      'panel.subtitle': '搜索会话内容、整理会话，并查看标题从哪里来。',
      'search.placeholder': '搜索会话内容（消息、工具调用与结果）…',
      'search.scope.conversation': '仅对话',
      'search.scope.all': '全部内容',
      'search.scope.label': '搜索范围',
      'search.hint': '按相关度排序：命中次数多、文档更短、时间更新的优先。',
      'search.hintRecent': '「时间」只重排已加载的命中；继续翻页仍按相关度取数。',
      'search.loading': '正在搜索…',
      'search.empty': '没有匹配的会话内容。',
      'search.failed': '搜索失败：{reason}',
      'search.more': '加载更多',
      'search.moreFailed': '加载更多失败：{reason}',
      'search.restarted': '索引已更新，已从第一页重新开始。',
      'search.rank': '第 {n} 条',
      'sort.relevance': '相关度',
      'sort.recent': '时间',
      'sort.label': '排序方式',
      'manage.count': '共 {n} 个会话',
      'manage.filtered': '已加载 {total} · 筛选后 {shown}',
      'search.filtered': '筛选后 {shown} / 共 {total} 条',
      'filter.clear': '清除筛选',
      'scope.all': '全部工作区',
      'scope.workspace': '工作区',
      'scope.unassigned': '未归入工作区',
      'filter.provenance': '命名来源',
      'filter.archived': '显示已归档',
      'prov.all': '全部命名',
      'prov.user': '手动命名',
      'prov.provider': 'AI 总结',
      'prov.fallback': '自动截取',
      'prov.untitled': '尚未命名',
      'prov.none': '尚无标题',
      'action.open': '打开',
      'action.rename': '重命名',
      'action.save': '保存',
      'action.cancel': '取消',
      'action.close': '关闭',
      'action.pin': '固定',
      'action.unpin': '取消固定',
      'action.archive': '归档',
      'action.unarchive': '恢复',
      'action.retitle': '重新生成标题',
      'action.retitle.force': '仍然重新生成',
      'action.retry': '重试',
      'rename.empty': '标题不能为空。',
      'rename.done': '已重命名为「{title}」。',
      'pin.done': '已固定该会话。',
      'unpin.done': '已取消固定。',
      'archive.done': '已归档该会话。',
      'unarchive.done': '已恢复该会话。',
      'retitle.pinned': '该会话标题由你手动命名。继续会用模型总结覆盖它。',
      'retitle.cold': '请先打开该会话，再重新生成标题。',
      'retitle.noinput': '该会话还没有可总结的用户输入。',
      'retitle.done': '标题已更新为「{title}」。',
      'archive.running': '该会话仍在运行，停止运行并归档？',
      'archive.stop': '停止并归档',
      'notice.failed': '操作失败：{reason}',
      'empty.sessions': '还没有可管理的会话。',
      'empty.filtered': '当前筛选下没有会话。',
      'empty.searching': '搜索时会隐藏管理列表。',
      'untitled.mark': '尚未命名',
      'badge.running': '正在运行',
      'badge.pinned': '已固定',
      'row.openInView': '在会话视图中查看',
      'menu.openInView': '在会话视图中查看',
      'error.host': '无法连接会话视图后端（Host 半未加载？）。',
      'session.fallbackTitle': '未命名会话',
    }

    const en = {
      'panel.label': 'Session view',
      'panel.title': 'Session view',
      'panel.subtitle': 'Search session content, organize sessions, and see where each title came from.',
      'search.placeholder': 'Search session content (messages, tool calls, results)…',
      'search.scope.conversation': 'Messages only',
      'search.scope.all': 'All content',
      'search.scope.label': 'Search scope',
      'search.hint': 'Ranked by relevance: more matches, shorter document, newer event first.',
      'search.hintRecent': 'Recent only reorders the hits already loaded; Load more still pages by relevance.',
      'search.loading': 'Searching…',
      'search.empty': 'No matching session content.',
      'search.failed': 'Search failed: {reason}',
      'search.more': 'Load more',
      'search.moreFailed': 'Could not load more: {reason}',
      'search.restarted': 'The index changed, so the search restarted from the first page.',
      'search.rank': 'Hit {n}',
      'sort.relevance': 'Relevance',
      'sort.recent': 'Recent',
      'sort.label': 'Sort order',
      'manage.count': '{n} sessions',
      'manage.filtered': '{total} loaded · {shown} shown',
      'search.filtered': '{shown} of {total} hits shown',
      'filter.clear': 'Clear filters',
      'scope.all': 'All workspaces',
      'scope.workspace': 'Workspace',
      'scope.unassigned': 'Unassigned',
      'filter.provenance': 'Title source',
      'filter.archived': 'Show archived',
      'prov.all': 'Any title',
      'prov.user': 'Named by you',
      'prov.provider': 'AI summary',
      'prov.fallback': 'Auto excerpt',
      'prov.untitled': 'Untitled',
      'prov.none': 'No title yet',
      'action.open': 'Open',
      'action.rename': 'Rename',
      'action.save': 'Save',
      'action.cancel': 'Cancel',
      'action.close': 'Dismiss',
      'action.pin': 'Pin',
      'action.unpin': 'Unpin',
      'action.archive': 'Archive',
      'action.unarchive': 'Restore',
      'action.retitle': 'Regenerate title',
      'action.retitle.force': 'Regenerate anyway',
      'action.retry': 'Retry',
      'rename.empty': 'A title cannot be empty.',
      'rename.done': 'Renamed to “{title}”.',
      'pin.done': 'Session pinned.',
      'unpin.done': 'Session unpinned.',
      'archive.done': 'Session archived.',
      'unarchive.done': 'Session restored.',
      'retitle.pinned': 'You named this session. Continuing replaces your title with a model summary.',
      'retitle.cold': 'Open the session first, then regenerate its title.',
      'retitle.noinput': 'This session has no user prompt to summarize yet.',
      'retitle.done': 'Title updated to “{title}”.',
      'archive.running': 'This session is still running. Stop it and archive?',
      'archive.stop': 'Stop and archive',
      'notice.failed': 'Action failed: {reason}',
      'empty.sessions': 'No session to manage yet.',
      'empty.filtered': 'No session matches the current filter.',
      'empty.searching': 'The management list is hidden while searching.',
      'untitled.mark': 'Untitled',
      'badge.running': 'Running',
      'badge.pinned': 'Pinned',
      'row.openInView': 'Open in session view',
      'menu.openInView': 'Open in session view',
      'error.host': 'The session view backend is unreachable (Host half not loaded?).',
      'session.fallbackTitle': 'Untitled session',
    }

    // ---------------------------------------------------------------------
    // Cross-registration state
    // ---------------------------------------------------------------------

    /**
     * Module-level handoff between the sidebar row action and the panel. Both
     * registrations live in this module, so a tiny store is enough; it never
     * outlives the Client run.
     */
    const focusStore = (() => {
      let current = null
      let reset = false
      const listeners = new Set()
      return {
        get() {
          return current
        },
        takeReset() {
          const value = reset
          reset = false
          return value
        },
        set(sessionId, options) {
          current = sessionId
          reset = options !== undefined && options.resetFilters === true
          for (const listener of listeners) listener(current)
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }
    })()

    /**
     * The panel is a keyed `main` entry, so it unmounts whenever the user opens a
     * conversation. Browsing state therefore lives here instead of component
     * state, and returning to the view resumes the same search and filters.
     */
    const viewStore = { query: '', scope: 'all', provenance: 'all', sort: 'relevance', showArchived: false }

    /** Per-session folded title provenance, keyed by session id. */
    const titleCache = new Map()

    /** Locators for the panel's row elements, used to reveal a focused row. */
    const rowNodes = new Map()

    // ---------------------------------------------------------------------
    // Host calls
    // ---------------------------------------------------------------------

    /**
     * Attach a stable code to an error.
     * @param code - machine-readable code.
     * @param text - human-readable text.
     * @returns the tagged Error.
     */
    function tagged(code, text) {
      const error = new Error(text)
      error.code = code
      return error
    }

    /**
     * Read a stable code off any thrown value, including Harness remote wrappers.
     * @param error - thrown value.
     * @returns the code, or an empty string.
     */
    function codeOf(error) {
      if (error === null || typeof error !== 'object') return ''
      if (typeof error.code === 'string') return error.code
      const rpc = error.rpcError
      if (rpc !== null && typeof rpc === 'object' && typeof rpc.code === 'string') return rpc.code
      return ''
    }

    /** Route spelling that answered last, so later calls skip the probe. */
    let resolvedApi = null

    /**
     * Call the Host half.
     * @param payload - request envelope with an `op` field.
     * @param signal - optional cancellation.
     * @returns the response value.
     */
    async function callHost(payload, signal) {
      const order =
        resolvedApi === null
          ? API_CANDIDATES
          : [resolvedApi].concat(API_CANDIDATES.filter((candidate) => candidate !== resolvedApi))
      const request = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'same-origin',
        signal,
      }
      for (const path of order) {
        let response
        try {
          response = await fetch(path, request)
        } catch (error) {
          if (error && error.name === 'AbortError') throw error
          continue
        }
        if (!response.ok) {
          if (response.status === 404 || response.status === 405) continue
          throw tagged('session-view/http', `HTTP ${String(response.status)}`)
        }
        let body
        try {
          body = await response.json()
        } catch {
          continue
        }
        if (body === null || typeof body !== 'object' || typeof body.ok !== 'boolean') continue
        resolvedApi = path
        if (body.ok !== true) {
          const failure = body.error
          throw tagged(
            (failure && failure.code) || 'session-view/internal',
            (failure && failure.message) || 'request failed',
          )
        }
        return body.value
      }
      throw tagged('session-view/unreachable', 'host route unreachable')
    }

    /**
     * Fold titles for ids that are not cached yet.
     * @param ids - session ids to resolve.
     * @returns the cache snapshot for the requested ids.
     */
    async function loadTitles(ids) {
      const now = Date.now()
      const missing = []
      for (const id of ids) {
        const cached = titleCache.get(id)
        if (cached === undefined || now - cached.at > TITLE_TTL_MS) missing.push(id)
      }
      if (missing.length > 0) {
        const value = await callHost({ op: 'titles', ids: missing })
        for (const item of value.items) titleCache.set(item.sessionId, { at: now, ...item })
      }
      const snapshot = {}
      for (const id of ids) snapshot[id] = titleCache.get(id) || null
      return snapshot
    }

    // ---------------------------------------------------------------------
    // Presentation helpers
    // ---------------------------------------------------------------------

    /**
     * Prefer the slot-provided translator, falling back to the bound namespace.
     * @param props - component props.
     * @returns a translate function.
     */
    function translatorOf(props) {
      if (typeof props.t === 'function') return props.t
      if (typeof props.tFallback === 'function') return props.tFallback
      return (key) => key
    }

    /**
     * Interpolate `{name}` placeholders in one locale string.
     * @param text - locale string.
     * @param params - replacement values.
     * @returns the interpolated text.
     */
    function format(text, params) {
      if (params === undefined) return text
      return String(text).replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
      )
    }

    /**
     * Format one durable timestamp for a list row.
     * @param value - epoch milliseconds.
     * @returns compact local date-time text.
     */
    function formatTime(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return ''
      try {
        return new Intl.DateTimeFormat(undefined, {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(value))
      } catch {
        return new Date(value).toISOString().slice(5, 16).replace('T', ' ')
      }
    }

    /**
     * Read a human-readable reason from an action failure.
     * @param error - thrown value.
     * @param t - translate function.
     * @returns the reason text.
     */
    function reasonOf(error, t) {
      if (error === null || error === undefined) return t('error.host')
      if (codeOf(error) === 'session-view/unreachable') return t('error.host')
      if (typeof error.message === 'string' && error.message !== '') return error.message
      return String(error)
    }

    /**
     * Normalize a query into lower-case highlight terms.
     * @param query - raw query.
     * @returns terms, longest first so overlapping terms prefer the longer match.
     */
    function termsOf(query) {
      return query
        .trim()
        .toLowerCase()
        .split(/\s+/u)
        .filter((term) => term !== '')
        .sort((a, b) => b.length - a.length)
    }

    /**
     * Find the next position at or after `from` that starts any term.
     * @param lower - lower-cased text.
     * @param terms - lower-case terms.
     * @param from - search start.
     * @returns the index, or -1.
     */
    function nextMatch(lower, terms, from) {
      let best = -1
      for (const term of terms) {
        if (term === '') continue
        const found = lower.indexOf(term, from)
        if (found !== -1 && (best === -1 || found < best)) best = found
      }
      return best
    }

    /**
     * Split text into plain and matched runs for the current query terms.
     * @param text - snippet text.
     * @param terms - lower-case query terms, longest first.
     * @returns an array of strings and match spans.
     */
    function highlight(text, terms) {
      if (terms.length === 0 || text === '') return [text]
      const lower = text.toLowerCase()
      const runs = []
      let index = 0
      while (index < text.length) {
        let hit = ''
        for (const term of terms) {
          if (term !== '' && lower.startsWith(term, index)) {
            hit = term
            break
          }
        }
        if (hit === '') {
          const next = nextMatch(lower, terms, index)
          const end = next === -1 ? text.length : next
          runs.push(text.slice(index, end))
          index = end
        } else {
          runs.push(h('mark', { key: `m${String(index)}`, className: 'dsv-mark' }, text.slice(index, index + hit.length)))
          index += hit.length
        }
      }
      return runs
    }

    /**
     * Render one segmented toggle.
     * @param label - button text.
     * @param active - whether it is the current choice.
     * @param onClick - selection handler.
     * @returns the button element.
     */
    function segmented(label, active, onClick) {
      return h(
        'button',
        {
          type: 'button',
          className: `dsv-segment${active ? ' dsv-segment-active' : ''}`,
          'aria-pressed': active === true,
          onClick,
        },
        label,
      )
    }

    /**
     * Render one labelled dropdown.
     * @param props - label, value, options, and change handler.
     * @returns the select element wrapped with its label.
     */
    function selectControl(props) {
      return h(
        'label',
        { className: 'dsv-select' },
        h('span', { className: 'dsv-select-label' }, props.label),
        h(
          'select',
          {
            className: 'dsv-select-control',
            value: props.value,
            onChange: (event) => props.onChange(event.target.value),
          },
          props.options.map((option) => h('option', { key: option.value, value: option.value }, option.label)),
        ),
      )
    }

    /**
     * Render one compact icon button with an accessible name.
     * @param props - label, glyph, disabled, and click handler.
     * @returns the button element.
     */
    function iconButton(props) {
      return h(
        'button',
        {
          type: 'button',
          className: `dsv-icon-button${props.active ? ' dsv-icon-button-active' : ''}`,
          title: props.label,
          'aria-label': props.label,
          disabled: props.disabled === true,
          'aria-pressed': props.pressed,
          onClick: props.onClick,
        },
        props.glyph,
      )
    }

    /** 16px glyphs for the row actions. */
    const glyphs = {
      open: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M4 12 12 4M6 4h6v6', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' })),
      rename: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3 12.9h1.7L12.6 5a1.2 1.2 0 0 0-1.7-1.7L3 11.2v1.7Z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }),
        h('path', { d: 'M9.7 4.6 11.4 6.3', stroke: 'currentColor', strokeWidth: 1.3 })),
      retitle: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M13 8a5 5 0 1 1-1.6-3.7', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('path', { d: 'M13.4 2.9v3.2H10.2', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' })),
      pin: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M8 2.4l1.7 3.4 3.7.5-2.7 2.6.6 3.7L8 10.9l-3.3 1.7.6-3.7L2.6 6.3l3.7-.5L8 2.4Z',
          stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round',
        })),
      pinActive: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true },
        h('path', {
          d: 'M8 2.4l1.7 3.4 3.7.5-2.7 2.6.6 3.7L8 10.9l-3.3 1.7.6-3.7L2.6 6.3l3.7-.5L8 2.4Z',
          fill: 'currentColor', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round',
        })),
      archive: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 2.4, y: 3, width: 11.2, height: 2.6, rx: 0.9, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M3.4 5.6v6.5a1 1 0 0 0 1 1h7.2a1 1 0 0 0 1-1V5.6', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M6.4 8.2h3.2', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' })),
      restore: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 2.4, y: 3, width: 11.2, height: 2.6, rx: 0.9, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M3.4 5.6v6.5a1 1 0 0 0 1 1h7.2a1 1 0 0 0 1-1V5.6', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M8 11.2V7.6M6.6 9l1.4-1.4L9.4 9', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' })),
      check: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3.2 8.6 6.4 11.8 12.8 4.6', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' })),
      close: h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' })),
    }

    // ---------------------------------------------------------------------
    // Derivation
    // ---------------------------------------------------------------------

    /**
     * Order rows: pinned first in pin order, then by most recent activity.
     * @param rows - rows of one group.
     * @param pinnedOrder - global pin set, most recently pinned first.
     * @returns a new sorted array.
     */
    function sortRows(rows, pinnedOrder) {
      const pinIndex = new Map()
      pinnedOrder.forEach((sessionId, index) => pinIndex.set(sessionId, index))
      return rows.slice().sort((a, b) => {
        const aPin = pinIndex.has(a.id) ? pinIndex.get(a.id) : Number.MAX_SAFE_INTEGER
        const bPin = pinIndex.has(b.id) ? pinIndex.get(b.id) : Number.MAX_SAFE_INTEGER
        if (aPin !== bPin) return aPin - bPin
        return (b.updatedAt || 0) - (a.updatedAt || 0)
      })
    }

    /**
     * Group session rows by workspace, in Host workspace order.
     * @param sessions - session list state.
     * @param workspaces - workspace snapshot.
     * @param showArchived - whether archived sessions stay in the list.
     * @returns ordered groups, with one trailing bucket for ungrouped sessions.
     */
    function buildGroups(sessions, workspaces, showArchived) {
      const pinnedOrder = workspaces.pinnedSessionIds || []
      const archived = new Set(workspaces.archivedSessionIds || [])
      const account = new Map()
      for (const item of workspaces.items || []) {
        for (const sessionId of item.sessionIds) account.set(sessionId, item.workspaceId)
      }
      const rows = []
      for (const sessionId of sessions.ids || []) {
        const session = sessions.byId[sessionId]
        if (session === undefined || session.blank === true) continue
        const isArchived = archived.has(sessionId)
        if (isArchived && showArchived !== true) continue
        rows.push({
          id: sessionId,
          title: session.title,
          running: session.running === true,
          archived: isArchived,
          time: formatTime(session.updatedAt),
          updatedAt: session.updatedAt,
          cwd: session.cwd,
        })
      }
      const byWorkspace = new Map()
      for (const row of rows) {
        const key = account.get(row.id) || ''
        if (!byWorkspace.has(key)) byWorkspace.set(key, [])
        byWorkspace.get(key).push(row)
      }
      const groups = []
      for (const item of workspaces.items || []) {
        const groupRows = byWorkspace.get(item.workspaceId)
        if (groupRows === undefined || groupRows.length === 0) continue
        groups.push({ key: item.workspaceId, title: item.title || item.path, rows: sortRows(groupRows, pinnedOrder) })
      }
      const rest = byWorkspace.get('')
      if (rest !== undefined && rest.length > 0) {
        groups.push({ key: '', title: '', rows: sortRows(rest, pinnedOrder) })
      }
      return groups
    }

    /**
     * Resolve which group a session id belongs to.
     * @param sessionId - target session.
     * @param groups - built groups.
     * @returns the group key, or undefined.
     */
    function groupKeyOf(sessionId, groups) {
      for (const group of groups) {
        if (group.rows.some((row) => row.id === sessionId)) return group.key
      }
      return undefined
    }

    /**
     * Resolve the display title of a session's workspace.
     * @param sessionId - target session.
     * @param groups - built groups.
     * @returns the workspace title, or an empty string.
     */
    function groupTitleOf(sessionId, groups) {
      for (const group of groups) {
        if (group.rows.some((row) => row.id === sessionId)) return group.title
      }
      return ''
    }

    /**
     * Deduplicate ids while preserving order.
     * @param ids - ids possibly repeated.
     * @returns unique ids.
     */
    function dedupe(ids) {
      const seen = new Set()
      const unique = []
      for (const id of ids) {
        if (seen.has(id)) continue
        seen.add(id)
        unique.push(id)
      }
      return unique
    }

    // ---------------------------------------------------------------------
    // Sidebar additions
    // ---------------------------------------------------------------------

    /**
     * Sidebar panel icon, sized by the shell.
     * @param props - `{ size, active }` from the panel row.
     */
    function PanelIcon(props) {
      const size = typeof props.size === 'number' && props.size > 0 ? props.size : 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': true,
          style: { display: 'block' },
        },
        h('circle', { cx: 6.6, cy: 6.6, r: 4.1, stroke: 'currentColor', strokeWidth: 1.4 }),
        h('path', { d: 'M9.7 9.7 13.4 13.4', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
        h('path', { d: 'M4.6 5.3h4M4.6 7.6h2.6', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round', opacity: 0.75 }),
      )
    }

    /**
     * Hover button on one Session row: reveal that session in the view. The glyph
     * is a panel with content lines, deliberately distinct from the panel
     * sidebar's magnifier, because a magnifier on a row reads as "search".
     * @param props - owner share plus the injected opener.
     */
    function RowOpenAction(props) {
      const t = translatorOf(props)
      const label = t('row.openInView')
      return h(
        'button',
        {
          type: 'button',
          className: 'dsv-icon-button',
          title: label,
          'aria-label': label,
          onClick: () => props.openInView(props.sessionId),
        },
        h(
          'svg',
          { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
          h('rect', { x: 2.3, y: 3, width: 11.4, height: 10, rx: 1.6, stroke: 'currentColor', strokeWidth: 1.3 }),
          h('path', { d: 'M5 6.2h6M5 8.5h4.2M5 10.8h2.6', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round' }),
        ),
      )
    }

    /**
     * Menu row with the same action, so touch devices keep the entry point.
     * @param props - owner share, menu-state hook, injected opener.
     */
    function MenuOpenItem(props) {
      const t = translatorOf(props)
      // The slot always supplies this hook (its slot-level inject is fixed), so
      // the call is unconditional and the hook order cannot change.
      const menu = props.useMenuOpenState()
      const close = Array.isArray(menu) && typeof menu[1] === 'function' ? menu[1] : null
      return h(
        'button',
        {
          type: 'button',
          role: 'menuitem',
          className: 'dsv-menu-item',
          onClick: () => {
            if (close !== null) close(false)
            props.openInView(props.sessionId)
          },
        },
        t('menu.openInView'),
      )
    }

    /**
     * Non-interactive marker for a session the Harness has not titled yet, so the
     * workspace tree shows which rows still depend on auto-naming.
     * @param props - owner share plus the session list hook.
     */
    function UntitledMarker(props) {
      const t = translatorOf(props)
      const session = props.useSessions((state) => state.byId[props.sessionId])
      if (session === undefined || session.blank === true) return null
      if (typeof session.title === 'string' && session.title.trim() !== '') return null
      const label = t('untitled.mark')
      return h(
        'span',
        { className: 'dsv-untitled', title: label, 'aria-label': label, role: 'img' },
        h(
          'svg',
          { width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': true },
          h('circle', { cx: 6, cy: 6, r: 5, stroke: 'currentColor', strokeWidth: 1.1, strokeDasharray: '2 1.6' }),
          h('path', {
            d: 'M4.9 4.6a1.15 1.15 0 1 1 1.5 1.08c-.3.12-.4.32-.4.62v.2',
            stroke: 'currentColor',
            strokeWidth: 1.1,
            strokeLinecap: 'round',
          }),
          h('circle', { cx: 6, cy: 8.5, r: 0.62, fill: 'currentColor' }),
        ),
      )
    }

    // ---------------------------------------------------------------------
    // Session view panel
    // ---------------------------------------------------------------------

    /**
     * The center-column panel: content search on top, session management below.
     * @param props - slot runtime props plus the injected actions.
     */
    function SessionViewPanel(props) {
      const t = translatorOf(props)
      const actions = props.actions
      const sessions = props.useSessions((state) => state)
      const workspaces = props.useWorkspaces((state) => state)

      const [query, setQueryState] = React.useState(() => viewStore.query)
      const [submitted, setSubmitted] = React.useState('')
      const [conversationOnly, setConversationOnly] = React.useState(false)
      const [scope, setScopeState] = React.useState(() => viewStore.scope)
      const [provenance, setProvenanceState] = React.useState(() => viewStore.provenance)
      const [sort, setSortState] = React.useState(() => viewStore.sort)
      const [showArchived, setShowArchivedState] = React.useState(() => viewStore.showArchived)
      const [searchState, setSearchState] = React.useState({
        status: 'idle',
        items: [],
        nextCursor: null,
        error: null,
        restarted: false,
      })
      const [moreError, setMoreError] = React.useState(null)
      /** Bumped by the error-state retry button, so the same query runs again. */
      const [retryTick, setRetryTick] = React.useState(0)
      const [titles, setTitles] = React.useState({})
      const [editing, setEditing] = React.useState(null)
      const [notice, setNotice] = React.useState(null)
      const [busyId, setBusyId] = React.useState(null)
      const [focused, setFocused] = React.useState(focusStore.get())

      // Writes go through these so a remount (opening a conversation and coming
      // back) restores the same browser state.
      const setQuery = (value) => {
        viewStore.query = value
        setQueryState(value)
      }
      const setScope = (value) => {
        viewStore.scope = value
        setScopeState(value)
      }
      const setProvenance = (value) => {
        viewStore.provenance = value
        setProvenanceState(value)
      }
      const setSort = (value) => {
        viewStore.sort = value
        setSortState(value)
      }
      const setShowArchived = (value) => {
        viewStore.showArchived = value
        setShowArchivedState(value)
      }

      // The row action may hand over a session while the panel is already open.
      React.useEffect(
        () =>
          focusStore.subscribe(() => {
            setFocused(focusStore.get())
            if (!focusStore.takeReset()) return
            // Reveal any target, even one hidden by the current filters.
            setQuery('')
            setSubmitted('')
            setScope('all')
            setProvenance('all')
            setShowArchived(true)
          }),
        [],
      )

      // Debounced search, cancelled on the next keystroke or unmount.
      React.useEffect(() => {
        const trimmed = query.trim()
        if (trimmed === '') {
          setSubmitted('')
          setSearchState({ status: 'idle', items: [], nextCursor: null, error: null, restarted: false })
          setMoreError(null)
          return undefined
        }
        const controller = new AbortController()
        const timer = setTimeout(() => {
          setSubmitted(trimmed)
          setSearchState((previous) => ({ ...previous, status: 'loading', error: null }))
          setMoreError(null)
          callHost({ op: 'search', query: trimmed, limit: SEARCH_PAGE_SIZE, conversationOnly }, controller.signal)
            .then((value) => {
              setSearchState({
                status: 'ready',
                items: value.items,
                nextCursor: value.nextCursor,
                error: null,
                restarted: value.restarted === true,
              })
            })
            .catch((error) => {
              if (error && error.name === 'AbortError') return
              setSearchState({
                status: 'error',
                items: [],
                nextCursor: null,
                error: reasonOf(error, t),
                restarted: false,
              })
            })
        }, SEARCH_DEBOUNCE_MS)
        return () => {
          clearTimeout(timer)
          controller.abort()
        }
      }, [query, conversationOnly, retryTick])

      // Auto-dismiss a success notice; failures stay until dismissed.
      React.useEffect(() => {
        if (notice === null || notice.kind !== 'info') return undefined
        const timer = setTimeout(() => setNotice(null), NOTICE_TTL_MS)
        return () => clearTimeout(timer)
      }, [notice])

      const groups = React.useMemo(
        () => buildGroups(sessions, workspaces, showArchived),
        [sessions, workspaces, showArchived],
      )

      const sourceOf = React.useCallback(
        (sessionId) => {
          const cached = titles[sessionId] || titleCache.get(sessionId)
          if (cached === undefined || cached === null) return null
          return cached.source === undefined ? null : cached.source
        },
        [titles],
      )

      const sourceLabel = React.useCallback(
        (source) => {
          if (source === 'user') return t('prov.user')
          if (source === 'provider') return t('prov.provider')
          if (source === 'fallback') return t('prov.fallback')
          return t('prov.none')
        },
        [t],
      )

      const titleOf = React.useCallback(
        (row) => {
          const title = typeof row.title === 'string' ? row.title.trim() : ''
          return title !== '' ? title : t('session.fallbackTitle')
        },
        [t],
      )

      const matchesProvenance = React.useCallback(
        (sessionId, row) => {
          if (provenance === 'all') return true
          const source = sourceOf(sessionId)
          if (provenance === 'untitled') {
            if (source === 'user' || source === 'provider' || source === 'fallback') return false
            const title = row === undefined || typeof row.title !== 'string' ? '' : row.title.trim()
            return title === ''
          }
          return source === provenance
        },
        [provenance, sourceOf],
      )

      const filteredGroups = React.useMemo(
        () =>
          groups
            .filter((group) => scope === 'all' || group.key === scope)
            .map((group) => ({ ...group, rows: group.rows.filter((row) => matchesProvenance(row.id, row)) }))
            .filter((group) => group.rows.length > 0),
        [groups, scope, matchesProvenance],
      )

      const managementCount = filteredGroups.reduce((total, group) => total + group.rows.length, 0)
      const loadedCount = groups.reduce((total, group) => total + group.rows.length, 0)
      const filtersActive = scope !== 'all' || provenance !== 'all'

      const searchRows = React.useMemo(() => {
        if (searchState.status !== 'ready') return []
        const rows = searchState.items.map((item, index) => ({
          ...item,
          rank: index + 1,
          session: sessions.byId[item.sessionId],
        }))
        const inScope = rows.filter((row) => scope === 'all' || groupKeyOf(row.sessionId, groups) === scope)
        const byProvenance = inScope.filter((row) => matchesProvenance(row.sessionId, row.session))
        if (sort === 'recent') return byProvenance.slice().sort((a, b) => b.time - a.time)
        return byProvenance
      }, [searchState, sessions, scope, groups, matchesProvenance, sort])

      const visibleIds = React.useMemo(() => {
        if (submitted !== '') return dedupe(searchRows.map((row) => row.sessionId))
        return dedupe(filteredGroups.flatMap((group) => group.rows.map((row) => row.id)))
      }, [submitted, searchRows, filteredGroups])

      React.useEffect(() => {
        let cancelled = false
        if (visibleIds.length === 0) return undefined
        loadTitles(visibleIds.slice(0, 200))
          .then((snapshot) => {
            if (!cancelled) setTitles((previous) => ({ ...previous, ...snapshot }))
          })
          .catch(() => {})
        return () => {
          cancelled = true
        }
      }, [visibleIds.join('|')])

      React.useEffect(() => {
        if (focused === null) return
        const node = rowNodes.get(focused)
        if (node !== undefined && typeof node.scrollIntoView === 'function') {
          node.scrollIntoView({ block: 'nearest' })
        }
      }, [focused, visibleIds.join('|')])

      const terms = termsOf(submitted)

      /**
       * Record one success notice.
       * @param sessionId - row the action belongs to.
       * @param text - localized message.
       */
      const succeeded = (sessionId, text) => setNotice({ kind: 'info', sessionId, text })

      /**
       * Run one row mutation with shared busy/notice handling.
       * @param sessionId - row the action belongs to.
       * @param operation - work to await.
       * @param successText - optional success message.
       */
      const run = async (sessionId, operation, successText) => {
        setBusyId(sessionId)
        setNotice(null)
        try {
          await operation()
          if (successText !== undefined) succeeded(sessionId, successText)
        } catch (error) {
          setNotice({ kind: 'error', sessionId, text: format(t('notice.failed'), { reason: reasonOf(error, t) }) })
        } finally {
          setBusyId(null)
        }
      }

      /**
       * Regenerate one title, offering the forced overwrite when it is pinned.
       * @param sessionId - target session.
       * @param force - whether to override a user title.
       */
      const retitle = async (sessionId, force) => {
        setBusyId(sessionId)
        setNotice(null)
        try {
          const value = await callHost({ op: 'retitle', sessionId, force: force === true })
          titleCache.set(sessionId, { at: Date.now(), sessionId, title: value.title, source: value.source })
          setTitles((previous) => ({ ...previous, [sessionId]: titleCache.get(sessionId) }))
          succeeded(sessionId, format(t('retitle.done'), { title: value.title }))
        } catch (error) {
          const code = codeOf(error)
          if (code === 'session-view/title-pinned') {
            setNotice({ kind: 'confirm', sessionId, text: t('retitle.pinned'), force: true })
          } else if (code === 'session-view/session-cold') {
            setNotice({ kind: 'error', sessionId, text: t('retitle.cold') })
          } else if (code === 'session-view/no-title-input') {
            setNotice({ kind: 'error', sessionId, text: t('retitle.noinput') })
          } else {
            setNotice({ kind: 'error', sessionId, text: format(t('notice.failed'), { reason: reasonOf(error, t) }) })
          }
        } finally {
          setBusyId(null)
        }
      }

      /**
       * Archive one session, asking before stopping a running turn. A confirmation
       * is not a success, so this owns its own notice instead of going through
       * `run()`.
       * @param sessionId - target session.
       * @param stop - whether the running work may be stopped.
       */
      const archiveFrom = async (sessionId, stop) => {
        setBusyId(sessionId)
        setNotice(null)
        try {
          await actions.archive(sessionId, stop)
          succeeded(sessionId, t('archive.done'))
        } catch (error) {
          if (codeOf(error) === 'workspace/session-active') {
            setNotice({ kind: 'confirm', sessionId, text: t('archive.running'), stop: true })
            return
          }
          setNotice({ kind: 'error', sessionId, text: format(t('notice.failed'), { reason: reasonOf(error, t) }) })
        } finally {
          setBusyId(null)
        }
      }

      /**
       * Commit the inline rename editor.
       * @param sessionId - row being renamed.
       * @param previousTitle - title before editing, to skip no-op writes.
       */
      const commitRename = (sessionId, previousTitle) => {
        if (editing === null || editing.sessionId !== sessionId) return
        const draft = editing.draft.trim()
        const before = typeof previousTitle === 'string' ? previousTitle.trim() : ''
        setEditing(null)
        if (draft === '') {
          setNotice({ kind: 'error', sessionId, text: t('rename.empty') })
          return
        }
        if (draft === before) return
        void run(
          sessionId,
          async () => {
            await actions.rename(sessionId, draft)
            titleCache.set(sessionId, { at: Date.now(), sessionId, title: draft, source: 'user' })
            setTitles((previous) => ({ ...previous, [sessionId]: titleCache.get(sessionId) }))
          },
          format(t('rename.done'), { title: draft }),
        )
      }

      /**
       * Append the next search page. A failed page keeps what is already shown.
       */
      const loadMore = async () => {
        if (searchState.nextCursor === null || searchState.status === 'loading') return
        setSearchState((previous) => ({ ...previous, status: 'loading' }))
        setMoreError(null)
        try {
          const value = await callHost({
            op: 'search',
            query: submitted,
            limit: SEARCH_PAGE_SIZE,
            cursor: searchState.nextCursor,
            conversationOnly,
          })
          setSearchState((previous) => {
            // A stale cursor makes the Host restart from the head; concatenating
            // then would duplicate the first page.
            if (value.restarted === true) {
              return {
                status: 'ready',
                items: value.items,
                nextCursor: value.nextCursor,
                error: null,
                restarted: true,
              }
            }
            return {
              status: 'ready',
              items: previous.items.concat(value.items),
              nextCursor: value.nextCursor,
              error: null,
              restarted: false,
            }
          })
        } catch (error) {
          setSearchState((previous) => ({ ...previous, status: 'ready' }))
          setMoreError(reasonOf(error, t))
        }
      }

      /**
       * Keep the row locator map in step with mounted rows.
       * @param sessionId - row identity.
       * @returns a React ref callback.
       */
      const rowRef = (sessionId) => (node) => {
        if (node === null) rowNodes.delete(sessionId)
        else rowNodes.set(sessionId, node)
      }

      const scopeOptions = React.useMemo(() => {
        const options = [{ value: 'all', label: t('scope.all') }]
        for (const group of groups) {
          options.push({ value: group.key, label: group.key === '' ? t('scope.unassigned') : group.title })
        }
        return options
      }, [groups, t])

      /**
       * Render the status/confirmation bar under the list.
       * @returns the bar element or null.
       */
      const noticeBar = () => {
        if (notice === null) return null
        // When the affected row is on screen the message renders inline, next to
        // the action that produced it; the bar is only for detached targets.
        if (typeof notice.sessionId === 'string' && rowNodes.has(notice.sessionId)) return null
        const confirm = notice.kind === 'confirm'
        return h(
          'div',
          {
            className: `dsv-notice${confirm ? ' dsv-notice-confirm' : notice.kind === 'error' ? ' dsv-notice-error' : ''}`,
            role: confirm ? 'alertdialog' : 'status',
            'aria-live': confirm ? undefined : 'polite',
          },
          h('span', { className: 'dsv-notice-text' }, notice.text),
          confirm
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'dsv-button',
                  autoFocus: true,
                  onClick: () => {
                    const target = notice.sessionId
                    const force = notice.force === true
                    const stop = notice.stop === true
                    setNotice(null)
                    void (force ? retitle(target, true) : archiveFrom(target, stop))
                  },
                },
                notice.force === true ? t('action.retitle.force') : t('archive.stop'),
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'dsv-button dsv-button-ghost',
              onClick: () => setNotice(null),
            },
            confirm ? t('action.cancel') : t('action.close'),
          ),
        )
      }

      /**
       * Render the action strip of one manageable row.
       * @param row - display row.
       * @param pinned - whether the session is pinned.
       * @param busy - whether a mutation is in flight for it.
       * @returns the action strip.
       */
      const managementActions = (row, pinned, busy) =>
        h(
          'div',
          { className: 'dsv-row-actions' },
          iconButton({
            label: t('action.rename'),
            glyph: glyphs.rename,
            disabled: busy,
            onClick: () => setEditing({ sessionId: row.id, draft: typeof row.title === 'string' ? row.title : '' }),
          }),
          iconButton({
            label: t('action.retitle'),
            glyph: glyphs.retitle,
            disabled: busy,
            onClick: () => void retitle(row.id, false),
          }),
          iconButton({
            label: pinned ? t('action.unpin') : t('action.pin'),
            glyph: pinned ? glyphs.pinActive : glyphs.pin,
            active: pinned,
            pressed: pinned,
            disabled: busy,
            onClick: () =>
              void run(
                row.id,
                () => actions.pin(row.id, !pinned),
                pinned ? t('unpin.done') : t('pin.done'),
              ),
          }),
          row.archived
            ? iconButton({
                label: t('action.unarchive'),
                glyph: glyphs.restore,
                disabled: busy,
                onClick: () => void run(row.id, () => actions.unarchive(row.id), t('unarchive.done')),
              })
            : iconButton({
                label: t('action.archive'),
                glyph: glyphs.archive,
                disabled: busy,
                onClick: () => void archiveFrom(row.id, false),
              }),
        )

      /**
       * Render one manageable session row.
       * @param row - display row derived from the session list.
       * @returns the row element.
       */
      const managementRow = (row) => {
        const source = sourceOf(row.id)
        const pinned = (workspaces.pinnedSessionIds || []).includes(row.id)
        const busy = busyId === row.id
        const isEditing = editing !== null && editing.sessionId === row.id
        const isFocused = focused === row.id
        const rowNotice = notice !== null && notice.sessionId === row.id ? notice : null
        return h(
          'div',
          {
            key: `s:${row.id}`,
            className: `dsv-row${isFocused ? ' dsv-row-focus' : ''}${row.archived ? ' dsv-row-archived' : ''}`,
            ref: rowRef(row.id),
          },
          h(
            'div',
            { className: 'dsv-row-main' },
            isEditing
              ? h('input', {
                  className: 'dsv-input dsv-input-inline',
                  value: editing.draft,
                  autoFocus: true,
                  'aria-label': t('action.rename'),
                  onChange: (event) => setEditing({ sessionId: row.id, draft: event.target.value }),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') commitRename(row.id, row.title)
                    if (event.key === 'Escape') setEditing(null)
                  },
                })
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsv-row-title-button',
                    onClick: () => actions.open(row.id),
                  },
                  titleOf(row),
                ),
            h(
              'div',
              { className: 'dsv-row-meta' },
              h('span', { className: 'dsv-badge dsv-badge-source' }, sourceLabel(source)),
              row.running
                ? h('span', { className: 'dsv-badge dsv-badge-live', role: 'img', 'aria-label': t('badge.running'), title: t('badge.running') }, '●')
                : null,
              pinned
                ? h('span', { className: 'dsv-badge', role: 'img', 'aria-label': t('badge.pinned'), title: t('badge.pinned') }, '★')
                : null,
              row.time === '' ? null : h('span', { className: 'dsv-time' }, row.time),
            ),
            rowNotice === null
              ? null
              : h(
                  'div',
                  { className: `dsv-row-notice dsv-row-notice-${rowNotice.kind}`, role: rowNotice.kind === 'confirm' ? 'alertdialog' : 'status' },
                  h('span', { className: 'dsv-row-notice-text' }, rowNotice.text),
                  rowNotice.kind === 'confirm'
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'dsv-button',
                          autoFocus: true,
                          onClick: () => {
                            const force = rowNotice.force === true
                            const stop = rowNotice.stop === true
                            setNotice(null)
                            void (force ? retitle(row.id, true) : archiveFrom(row.id, stop))
                          },
                        },
                        rowNotice.force === true ? t('action.retitle.force') : t('archive.stop'),
                      )
                    : null,
                  h(
                    'button',
                    { type: 'button', className: 'dsv-button dsv-button-ghost', onClick: () => setNotice(null) },
                    rowNotice.kind === 'confirm' ? t('action.cancel') : t('action.close'),
                  ),
                ),
          ),
          isEditing
            ? h(
                'div',
                { className: 'dsv-row-actions' },
                iconButton({ label: t('action.save'), glyph: glyphs.check, onClick: () => commitRename(row.id, row.title) }),
                iconButton({ label: t('action.cancel'), glyph: glyphs.close, onClick: () => setEditing(null) }),
              )
            : managementActions(row, pinned, busy),
        )
      }

      /**
       * Render the session-management list grouped by workspace.
       * @returns the list element.
       */
      const managementBody = () => {
        if (sessions.phase === 'pending' && Object.keys(sessions.byId).length === 0) {
          return h('p', { className: 'dsv-status', role: 'status' }, t('search.loading'))
        }
        if (managementCount === 0) {
          const anySessions = loadedCount > 0 || Object.keys(sessions.byId).length > 0
          return h(
            'div',
            null,
            h('p', { className: 'dsv-status', role: 'status' }, anySessions ? t('empty.filtered') : t('empty.sessions')),
            filtersActive
              ? h(
                  'button',
                  { type: 'button', className: 'dsv-button', onClick: clearFilters },
                  t('filter.clear'),
                )
              : null,
          )
        }
        return h(
          'div',
          { className: 'dsv-groups' },
          h(
            'div',
            { className: 'dsv-count-row' },
            h('p', { className: 'dsv-count' }, format(t('manage.count'), { n: managementCount })),
            filtersActive ? h('span', { className: 'dsv-time' }, format(t('manage.filtered'), { total: loadedCount, shown: managementCount })) : null,
            filtersActive
              ? h('button', { type: 'button', className: 'dsv-link', onClick: clearFilters }, t('filter.clear'))
              : null,
          ),
          filteredGroups.map((group) =>
            h(
              'section',
              { className: 'dsv-group', key: `g:${group.key}` },
              h('h2', { className: 'dsv-group-title' }, group.key === '' ? t('scope.unassigned') : group.title),
              group.rows.map(managementRow),
            ),
          ),
        )
      }

      /**
       * Reset every list filter, so a handoff row cannot stay hidden.
       */
      const clearFilters = () => {
        setScope('all')
        setProvenance('all')
        setQuery('')
        setSubmitted('')
      }

      /**
       * Render the ranked content-search results.
       * @returns the result list element.
       */
      const searchBody = () => {
        const hint = h('p', { className: 'dsv-count' }, sort === 'recent' ? t('search.hintRecent') : t('search.hint'))
        if (searchRows.length === 0) {
          return h(
            'div',
            null,
            searchState.restarted ? h('p', { className: 'dsv-status', role: 'status' }, t('search.restarted')) : null,
            h('p', { className: 'dsv-status', role: 'status' }, t('search.empty')),
            filtersActive
              ? h('button', { type: 'button', className: 'dsv-button', onClick: clearFilters }, t('filter.clear'))
              : null,
          )
        }
        return h(
          'div',
          { className: 'dsv-results' },
          hint,
          filtersActive ? h('p', { className: 'dsv-count' }, format(t('search.filtered'), { total: searchState.items.length, shown: searchRows.length })) : null,
          searchState.restarted ? h('p', { className: 'dsv-status', role: 'status' }, t('search.restarted')) : null,
          searchRows.map((row) => {
            const session = row.session
            const title = session !== undefined && typeof session.title === 'string' ? session.title : ''
            const workspaceLabel = groupTitleOf(row.sessionId, groups)
            const isFocused = focused === row.sessionId
            return h(
              'div',
              {
                key: `r:${row.sessionId}:${String(row.seq)}`,
                className: `dsv-row dsv-row-result${isFocused ? ' dsv-row-focus' : ''}`,
                ref: rowRef(row.sessionId),
              },
              h(
                'div',
                { className: 'dsv-row-main' },
                h(
                  'div',
                  { className: 'dsv-result-head' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsv-row-title-button',
                      onClick: () => actions.open(row.sessionId),
                    },
                    title.trim() === '' ? t('session.fallbackTitle') : title,
                  ),
                  h('span', { className: 'dsv-badge' }, format(t('search.rank'), { n: row.rank })),
                ),
                h(
                  'div',
                  { className: 'dsv-row-meta' },
                  workspaceLabel === '' ? null : h('span', { className: 'dsv-time' }, workspaceLabel),
                  h('span', { className: 'dsv-time' }, formatTime(row.time)),
                  h('span', { className: 'dsv-badge dsv-badge-source' }, sourceLabel(sourceOf(row.sessionId))),
                ),
                h('p', { className: 'dsv-snippet' }, highlight(row.snippet, terms)),
              ),
              h(
                'div',
                { className: 'dsv-row-actions' },
                iconButton({
                  label: t('action.open'),
                  glyph: glyphs.open,
                  onClick: () => actions.open(row.sessionId),
                }),
              ),
            )
          }),
          moreError === null
            ? null
            : h('p', { className: 'dsv-status dsv-status-error', role: 'alert' }, format(t('search.moreFailed'), { reason: moreError })),
          searchState.nextCursor === null
            ? null
            : h(
                'button',
                {
                  type: 'button',
                  className: 'dsv-button dsv-load-more',
                  disabled: searchState.status === 'loading',
                  onClick: () => void loadMore(),
                },
                t('search.more'),
              ),
        )
      }

      const header = h(
        'header',
        { className: 'dsv-header' },
        h(
          'div',
          { className: 'dsv-heading' },
          h('h1', { className: 'dsv-title' }, t('panel.title')),
          h('p', { className: 'dsv-subtitle' }, t('panel.subtitle')),
        ),
        h(
          'div',
          { className: 'dsv-search' },
          h('input', {
            className: 'dsv-input',
            type: 'search',
            value: query,
            placeholder: t('search.placeholder'),
            'aria-label': t('search.placeholder'),
            onChange: (event) => setQuery(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Escape') setQuery('')
            },
          }),
          h(
            'div',
            { className: 'dsv-segmented', role: 'group', 'aria-label': t('search.scope.label') },
            segmented(t('search.scope.conversation'), conversationOnly, () => setConversationOnly(true)),
            segmented(t('search.scope.all'), !conversationOnly, () => setConversationOnly(false)),
          ),
        ),
        h(
          'div',
          { className: 'dsv-toolbar' },
          selectControl({
            label: t('filter.provenance'),
            value: provenance,
            onChange: setProvenance,
            options: [
              { value: 'all', label: t('prov.all') },
              { value: 'user', label: t('prov.user') },
              { value: 'provider', label: t('prov.provider') },
              { value: 'fallback', label: t('prov.fallback') },
              { value: 'untitled', label: t('prov.untitled') },
            ],
          }),
          selectControl({
            label: t('scope.workspace'),
            value: scope,
            onChange: setScope,
            options: scopeOptions,
          }),
          h(
            'label',
            { className: 'dsv-check' },
            h('input', {
              type: 'checkbox',
              checked: showArchived,
              onChange: (event) => setShowArchived(event.target.checked),
            }),
            h('span', null, t('filter.archived')),
          ),
          submitted === ''
            ? null
            : h(
                'div',
                { className: 'dsv-segmented', role: 'group', 'aria-label': t('sort.label') },
                segmented(t('sort.relevance'), sort === 'relevance', () => setSort('relevance')),
                segmented(t('sort.recent'), sort === 'recent', () => setSort('recent')),
              ),
        ),
      )

      let body
      if (submitted === '') {
        body = managementBody()
      } else if (searchState.status === 'loading' && searchState.items.length === 0) {
        body = h('p', { className: 'dsv-status', role: 'status' }, t('search.loading'))
      } else if (searchState.status === 'error') {
        body = h(
          'div',
          null,
          h('p', { className: 'dsv-status dsv-status-error', role: 'alert' }, format(t('search.failed'), { reason: searchState.error || '' })),
          h('button', { type: 'button', className: 'dsv-button', onClick: () => setRetryTick((value) => value + 1) }, t('action.retry')),
        )
      } else {
        body = searchBody()
      }

      return h('div', { className: 'dsv-panel' }, header, h('div', { className: 'dsv-body' }, body), noticeBar())
    }

    /**
     * Turn a failed RemoteResult into a tagged Error.
     * @param result - the failed result.
     * @param fallback - message when the failure carries none.
     * @returns the tagged Error.
     */
    function failureOf(result, fallback) {
      const failure = result && result.error
      const code = failure && failure.code ? failure.code : 'session-view/remote'
      const text = failure && failure.message ? failure.message : fallback
      return tagged(code, text)
    }

    // ---------------------------------------------------------------------
    // Styles
    // ---------------------------------------------------------------------

    const CSS = `
.dsv-panel{display:flex;flex-direction:column;min-height:0;height:100%;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit}
.dsv-header{display:flex;flex-direction:column;gap:10px;padding:calc(20px + var(--dsh-frame-top-clearance, 0px)) 24px 12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.dsv-heading{display:flex;flex-direction:column;gap:2px}
.dsv-title{margin:0;font-size:20px;line-height:28px;font-weight:500}
.dsv-subtitle{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsv-search{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dsv-input{flex:1;min-width:180px;height:32px;padding:0 10px;border-radius:var(--dsw-radius-sm, 6px);border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.dsv-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dsv-input-inline{height:26px;font-size:13px}
.dsv-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.dsv-segmented{display:inline-flex;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm, 6px);overflow:hidden;flex:none}
.dsv-segment{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;padding:5px 10px;cursor:pointer}
.dsv-segment+.dsv-segment{border-left:1px solid var(--dsw-alias-border-l2)}
.dsv-segment-active{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:600}
.dsv-select{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsv-select-control{height:28px;border-radius:var(--dsw-radius-sm, 6px);border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:0 6px}
.dsv-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer}
.dsv-body{flex:1 1 auto;min-height:0;overflow:auto;padding:8px 24px 32px}
.dsv-count-row{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.dsv-count{margin:6px 0 10px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsv-link{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer}
.dsv-groups{display:flex;flex-direction:column;gap:14px}
.dsv-group{display:flex;flex-direction:column}
.dsv-group-title{margin:8px 0 4px;font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.dsv-row{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border-radius:var(--dsw-radius-sm, 6px);border:1px solid transparent}
.dsv-row+.dsv-row{border-top:1px solid var(--dsw-alias-border-l1)}
.dsv-row-focus{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}
.dsv-row-archived{opacity:.6}
.dsv-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.dsv-result-head{display:flex;align-items:center;gap:8px;min-width:0}
.dsv-row-title-button{appearance:none;border:0;background:transparent;padding:0;text-align:start;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.dsv-row-title-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:3px}
.dsv-row-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.dsv-badge{display:inline-flex;align-items:center;padding:0 5px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);font-size:11px;line-height:17px;color:var(--dsw-alias-label-secondary)}
.dsv-badge-source{color:var(--dsw-alias-label-primary)}
.dsv-badge-live{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.dsv-time{font-variant-numeric:tabular-nums}
.dsv-snippet{margin:2px 0 0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dsv-mark{background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, transparent);color:var(--dsw-alias-label-primary);border-radius:2px;padding:0 1px}
.dsv-row-actions{display:flex;flex-wrap:wrap;gap:2px;flex:none;justify-content:flex-end}
.dsv-button{appearance:none;height:26px;padding:0 10px;border-radius:var(--dsw-radius-sm, 6px);border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
.dsv-button:disabled{opacity:.5;cursor:default}
.dsv-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dsv-button-ghost{background:transparent;border-color:transparent;color:var(--dsw-alias-label-secondary)}
.dsv-load-more{margin:12px 0;align-self:center}
.dsv-status{margin:16px 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.dsv-status-error{color:var(--dsw-alias-state-error-primary)}
.dsv-notice{display:flex;align-items:center;gap:8px;padding:10px 24px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}
.dsv-notice-text{flex:1;min-width:0}
.dsv-notice-error{color:var(--dsw-alias-state-error-primary)}
.dsv-notice-confirm{color:var(--dsw-alias-state-warn-primary)}
.dsv-row-notice{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:4px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsv-row-notice-text{flex:1 1 100%}
.dsv-row-notice-error{color:var(--dsw-alias-state-error-primary)}
.dsv-row-notice-confirm{color:var(--dsw-alias-state-warn-primary)}
.dsv-row-notice-info{color:var(--dsw-alias-state-success-primary)}
.dsv-icon-button{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-sm, 6px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.dsv-icon-button:disabled{opacity:.45;cursor:default}
.dsv-icon-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dsv-icon-button-active{color:var(--dsw-alias-label-primary)}
.dsv-untitled{display:inline-flex;align-items:center;color:var(--dsw-alias-label-secondary);opacity:.8}
.dsv-menu-item{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;text-align:start;cursor:pointer}
@media (hover: hover) {
  .dsv-segment:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .dsv-select-control:hover{border-color:var(--dsw-alias-border-l3, var(--dsw-alias-border-l2))}
  .dsv-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .dsv-row-title-button:hover{color:var(--dsw-alias-brand-primary);text-decoration:underline}
  .dsv-button:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .dsv-button-ghost:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
  .dsv-icon-button:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .dsv-menu-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .dsv-link:hover{text-decoration:underline}
}
@media (prefers-reduced-motion: reduce) {
  .dsv-panel *{transition:none !important;animation:none !important}
}
`

    /**
     * Insert the plugin stylesheet for the lifetime of this Client run.
     * @returns a disposer removing the style element.
     */
    function insertStyles() {
      if (typeof document === 'undefined') return () => {}
      const element = document.createElement('style')
      element.setAttribute('data-dsh-plugin', '@local/dsh-session-view')
      element.textContent = CSS
      document.head.appendChild(element)
      return () => element.remove()
    }

    // ---------------------------------------------------------------------
    // Plugin body
    // ---------------------------------------------------------------------

    /**
     * Client half: register the panel, the sidebar row additions, and the styles.
     * @param ctx - Client root context.
     */
    function apply(ctx) {
      // A reload in one page lifetime can find the namespace already registered;
      // the duplicate throws, and an uncaught throw here would drop every slot.
      ctx.effect(() => {
        try {
          return ctx.locale.register(NS, { zh, en })
        } catch {
          return () => {}
        }
      }, 'session-view: dictionaries')
      ctx.effect(() => insertStyles(), 'session-view: styles')

      const tFallback = (key, params) => {
        try {
          return ctx.locale.bind(NS)(key, params)
        } catch {
          return key
        }
      }

      /**
       * Register one slot entry, tolerating a slot that is not declared here.
       * @param slot - slot key.
       * @param options - registration options.
       * @param component - React component for the entry.
       * @returns the injection disposer.
       */
      const mountSlot = (slot, options, component) =>
        ctx.slots.inject(slot, () => {
          try {
            return ctx.slots.register({ ...options, name: slot }, component)
          } catch (error) {
            // A silent empty registration is the hardest failure to diagnose from
            // the page; leave one line in the console instead.
            console.warn(`[session-view] slot "${slot}" could not be registered`, error)
            return () => {}
          }
        })

      // Services are resolved at use time, not at apply time: this Client module
      // may activate before the session/workspace faces exist, and a captured
      // `undefined` would silently disable every action for the whole page.
      /**
       * Reveal one session in this panel and select the panel.
       * @param sessionId - session the sidebar wants to inspect.
       */
      const openInView = (sessionId) => {
        focusStore.set(sessionId, { resetFilters: true })
        const layout = ctx.get('layout')
        if (layout === undefined || typeof layout.selectPanel !== 'function') return
        try {
          layout.selectPanel(PANEL_ID)
        } catch {
          // The panel is not registered yet; the focus handoff still applies once it is.
        }
      }

      const actions = {
        open(sessionId) {
          const uiWorkspace = ctx.get('uiWorkspace')
          if (uiWorkspace === undefined || typeof uiWorkspace.openSession !== 'function') return
          uiWorkspace.openSession(sessionId)
        },
        async rename(sessionId, title) {
          const remote = ctx.get('remote')
          const face = remote === undefined ? undefined : remote.session
          if (face === undefined || typeof face.rename !== 'function') {
            throw tagged('session-view/unavailable', 'session remote is unavailable')
          }
          const result = await face.rename({ sessionId, title })
          if (!result.ok) throw failureOf(result, 'rename failed')
        },
        async pin(sessionId, pinned) {
          const remote = ctx.get('remote')
          const face = remote === undefined ? undefined : remote.workspace
          if (face === undefined || typeof face.pinSession !== 'function') {
            throw tagged('session-view/unavailable', 'workspace remote is unavailable')
          }
          const result = pinned ? await face.pinSession({ sessionId }) : await face.unpinSession({ sessionId })
          if (!result.ok) throw failureOf(result, 'pin failed')
        },
        async archive(sessionId, stop) {
          const workspaces = ctx.get('workspaces')
          if (workspaces === undefined || typeof workspaces.archiveSession !== 'function') {
            throw tagged('session-view/unavailable', 'workspaces service is unavailable')
          }
          await workspaces.archiveSession(sessionId, stop === true ? { stopActivity: true } : {})
        },
        async unarchive(sessionId) {
          const workspaces = ctx.get('workspaces')
          if (workspaces === undefined || typeof workspaces.unarchiveSession !== 'function') {
            throw tagged('session-view/unavailable', 'workspaces service is unavailable')
          }
          await workspaces.unarchiveSession(sessionId)
        },
      }

      mountSlot(
        'sidebar.panellist',
        { id: PANEL_ID, order: 50, label: () => tFallback('panel.label'), locale: NS },
        PanelIcon,
      )

      mountSlot(
        'main',
        { key: PANEL_ID, locale: NS, inject: () => ({ actions, tFallback }) },
        SessionViewPanel,
      )

      mountSlot(
        'sidebar.workspaces.session.row.action',
        { id: 'session-view-open', order: 300, locale: NS, inject: () => ({ openInView, tFallback }) },
        RowOpenAction,
      )

      mountSlot(
        'sidebar.workspaces.session.menu.item',
        { id: 'session-view-open', order: 300, locale: NS, inject: () => ({ openInView, tFallback }) },
        MenuOpenItem,
      )

      mountSlot(
        'sidebar.session.row.trailing',
        { id: 'session-view-untitled', order: 300, locale: NS, inject: () => ({ tFallback }) },
        UntitledMarker,
      )

      // A reconnect may serve another Host generation, so folded titles must be
      // re-read instead of trusting the previous process's answer.
      ctx.on('connection/reset', () => titleCache.clear())
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    }
  },
})
