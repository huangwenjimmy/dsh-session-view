/**
 * Host half of @local/dsh-session-view.
 *
 * The Client half never folds session logs itself. It asks this half for three
 * derived views over the running Harness, reached through one authenticated
 * exact route on the shared API channel (`/api/session-view`):
 *
 *   titles   - durable title + provenance (`user` / `provider` / `fallback`) per
 *              session, folded through `ctx.sessionQuery` so a title the user
 *              typed is distinguishable from one the model summarized.
 *   search   - ranked full-text hits over the real corpus through
 *              `ctx.sessionQuery.searchSessions`. This deliberately does not go
 *              through `ctx.sessions.search` (the sidebar's face): that one is
 *              pinned to the first page of 20 conversation-only hits, while the
 *              view needs cursor paging, every indexable event type, and the
 *              matching event position.
 *   retitle  - regenerate a title on demand through `ctx.sessionTitle.refresh`.
 *              A user-set title is reported as pinned unless the caller forces
 *              the overwrite, which is the documented "unpin" path.
 */
export const name = 'session-view'

/** The exact URL this Host half serves on the shared authenticated API channel. */
export const ROUTE_PATH = '/api/session-view'

/**
 * Hard dependency: the authenticated API channel this route joins. Everything
 * else is read with `ctx.get()` inside the handlers, so the row still activates
 * in a composition that lacks one of the newer read services.
 */
export const inject = ['connection']

/** Upper bounds, so one browser tab cannot ask for an unbounded scan. */
const MAX_TITLE_IDS = 200
const MAX_SEARCH_LIMIT = 100
const MAX_QUERY_CHARS = 500

/**
 * Host half wiring: one exact Fetch route on the authenticated API channel.
 * @param ctx - Host context with the session query, title, and agent services.
 */
export function apply(ctx) {
  const route = {
    path: ROUTE_PATH,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: (request) => handle(ctx, request),
  }
  const dispose = ctx.connection.fetch.register(route)
  ctx.effect(() => () => void Promise.resolve(dispose()).catch(() => {}), 'session-view: /api route')
}

/**
 * Answer one session-view request.
 * @param ctx - Host context.
 * @param request - Admitted Fetch request on `/api/session-view`.
 * @returns a JSON response; business failures keep HTTP 200 and set `ok: false`.
 */
async function handle(ctx, request) {
  if (request.method === 'GET') return ok({ capabilities: capabilitiesOf(ctx) })
  let body
  try {
    body = await request.json()
  } catch {
    return fail('session-view/bad-request', 'request body must be JSON')
  }
  if (body === null || typeof body !== 'object') {
    return fail('session-view/bad-request', 'request body must be a JSON object')
  }
  try {
    switch (body.op) {
      case 'ping':
        return ok({ capabilities: capabilitiesOf(ctx) })
      case 'titles':
        return await titles(ctx, body)
      case 'search':
        return await search(ctx, body)
      case 'retitle':
        return await retitle(ctx, body)
      default:
        return fail('session-view/bad-request', `unknown op: ${String(body.op)}`)
    }
  } catch (error) {
    return fail(errorCode(error), message(error))
  }
}

/**
 * Report which halves of the feature this Host can serve.
 * @param ctx - Host context.
 * @returns availability flags for the Client half.
 */
function capabilitiesOf(ctx) {
  return {
    sessionQuery: ctx.get('sessionQuery') !== undefined,
    sessionTitle: ctx.get('sessionTitle') !== undefined,
    agents: ctx.get('agents') !== undefined,
  }
}

/**
 * Fold durable titles and their provenance for the requested sessions.
 * @param ctx - Host context.
 * @param body - `{ ids?: string[] }`; omission folds the newest sessions.
 * @returns `{ items: [{ sessionId, title, source, updatedAt, messageCount }] }`.
 */
async function titles(ctx, body) {
  const query = ctx.get('sessionQuery')
  if (query === undefined) return fail('session-view/unavailable', 'session query is not mounted')
  let ids = Array.isArray(body.ids) ? body.ids.filter((id) => typeof id === 'string') : []
  if (ids.length === 0) {
    const records = await query.listSessions()
    ids = records.slice(0, MAX_TITLE_IDS).map((record) => record.header.id)
  }
  ids = ids.slice(0, MAX_TITLE_IDS)
  const results = await query.readTitleSnapshots(ids)
  const items = results.map((result) => {
    if (result.status === 'rejected') {
      return { sessionId: result.sessionId, title: null, source: null, updatedAt: null, messageCount: 0 }
    }
    const snapshot = result.value.title
    return {
      sessionId: result.sessionId,
      title: snapshot === undefined ? null : snapshot.title,
      source: snapshot === undefined ? null : snapshot.source.kind,
      updatedAt: snapshot === undefined ? null : snapshot.updatedAt,
      messageCount: snapshot === undefined ? 0 : snapshot.messageSeqs.length,
    }
  })
  return ok({ items })
}

/**
 * Run one ranked content search page over the live-preferred corpus.
 * @param ctx - Host context.
 * @param body - `{ query, limit?, cursor?, conversationOnly? }`.
 * @returns `{ items, nextCursor, restarted }`.
 */
async function search(ctx, body) {
  const query = ctx.get('sessionQuery')
  if (query === undefined) return fail('session-view/unavailable', 'session query is not mounted')
  const text = typeof body.query === 'string' ? body.query : ''
  if (text.trim() === '') return fail('session-view/bad-request', 'query must not be blank')
  if (text.length > MAX_QUERY_CHARS) {
    return fail('session-view/bad-request', `query must be at most ${String(MAX_QUERY_CHARS)} characters`)
  }
  if (text.includes('\u0000')) return fail('session-view/bad-request', 'query must not contain NUL')
  const limit = clampLimit(body.limit)
  const conversationOnly = body.conversationOnly === true
  const request = { query: text, limit }
  // The sidebar face narrows to conversation text; the view can ask for anything
  // the index holds, including tool calls and results.
  if (conversationOnly) {
    request.eventFilters = [
      { kind: 'type', values: ['user/message', 'assistant/message'] },
      { kind: 'surface', values: ['current'] },
    ]
  }
  if (typeof body.cursor === 'string' && body.cursor !== '') request.cursor = body.cursor
  let restarted = false
  let page
  try {
    page = await query.searchSessions(request)
  } catch (error) {
    // A cursor belongs to one normalized request plus one corpus generation; the
    // corpus moved under it. Retry once from the head instead of failing the view.
    if (errorCode(error) === 'SESSION_QUERY_STALE_CURSOR' && request.cursor !== undefined) {
      restarted = true
      delete request.cursor
      page = await query.searchSessions(request)
    } else {
      throw error
    }
  }
  const items = page.items.map((hit) => ({
    sessionId: hit.bestMatch.sessionId,
    seq: hit.bestMatch.seq,
    type: hit.bestMatch.type,
    time: hit.bestMatch.time,
    surface: hit.bestMatch.surface,
    snippet: hit.bestMatch.snippet,
    live: hit.live === true,
  }))
  return ok({ items, nextCursor: page.nextCursor ?? null, restarted })
}

/**
 * Regenerate one session's title, refusing to silently overwrite a user title.
 * @param ctx - Host context.
 * @param body - `{ sessionId, force? }`.
 * @returns `{ title, source }` for the accepted title.
 */
async function retitle(ctx, body) {
  const titlesService = ctx.get('sessionTitle')
  const agents = ctx.get('agents')
  if (titlesService === undefined || agents === undefined) {
    return fail('session-view/unavailable', 'session title is not mounted')
  }
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
  if (sessionId === '') return fail('session-view/bad-request', 'sessionId is required')
  const agent = agents.get(sessionId)
  if (agent === undefined) {
    // refresh() only accepts a live Session; a cold log has no writer to append to.
    return fail('session-view/session-cold', 'open the session before regenerating its title')
  }
  const current = titlesService.get(agent.session)
  if (body.force !== true && current !== undefined && current.source.kind === 'user') {
    return fail('session-view/title-pinned', 'this session was named by the user')
  }
  const snapshot = await titlesService.refresh(agent.session)
  if (snapshot === undefined) {
    return fail('session-view/no-title-input', 'the session has no eligible prompt to summarize')
  }
  return ok({ title: snapshot.title, source: snapshot.source.kind })
}

/**
 * Clamp a requested page size into the backend's accepted range.
 * @param value - requested limit, if any.
 * @returns a positive integer at most {@link MAX_SEARCH_LIMIT}.
 */
function clampLimit(value) {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isSafeInteger(numeric) || numeric < 1) return 20
  return Math.min(numeric, MAX_SEARCH_LIMIT)
}

/**
 * Build a success envelope.
 * @param value - JSON value for the Client half.
 * @returns a JSON response.
 */
function ok(value) {
  return json({ ok: true, value })
}

/**
 * Build a business-failure envelope. HTTP stays 200 so the Client can read the code.
 * @param code - stable machine-readable code.
 * @param message - human-readable explanation.
 * @returns a JSON response.
 */
function fail(code, message) {
  return json({ ok: false, error: { code, message } })
}

/**
 * Serialize one JSON envelope.
 * @param payload - JSON value.
 * @param status - HTTP status.
 * @returns a JSON response with no-store caching.
 */
function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

/**
 * Read the stable code off an error, including the Harness error shape.
 * @param error - thrown value.
 * @returns the code, or a generic fallback.
 */
function errorCode(error) {
  if (error !== null && typeof error === 'object') {
    if (typeof error.code === 'string' && error.code !== '') return error.code
    if (typeof error.name === 'string' && error.name !== '') return error.name
  }
  return 'session-view/internal'
}

/**
 * Read a message off an error.
 * @param error - thrown value.
 * @returns human-readable text.
 */
function message(error) {
  if (error instanceof Error) return error.message
  return String(error)
}
