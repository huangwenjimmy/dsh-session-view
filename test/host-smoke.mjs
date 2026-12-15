/**
 * Host-half smoke test.
 *
 * Runs the real `apply()` against a stub Cordis context so the route contract,
 * the ranking/paging pass-through, the stale-cursor retry, and the pinned-title
 * refusal are exercised without a running Harness. Not shipped: `files` omits it.
 *
 * Run: node test/host-smoke.mjs
 */
import assert from 'node:assert/strict'
import { apply, ROUTE_PATH } from '../index.js'

/** One captured route plus the services the handlers read. */
const services = {}
let route

const ctx = {
  connection: { fetch: { register(candidate) { route = candidate; return async () => {} } } },
  effect(callback) { callback() },
  get(name) { return services[name] },
}

apply(ctx)
assert.equal(ROUTE_PATH, '/api/session-view')
assert.equal(route.path, '/api/session-view')
assert.deepEqual(route.methods, ['GET', 'POST'])
assert.equal(route.requestBody, 'buffered')

/** Post one JSON body through the captured route. */
async function post(body) {
  const response = await route.fetch(
    new Request('http://localhost/api/session-view', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  )
  return { status: response.status, body: await response.json() }
}

// --- ping / GET --------------------------------------------------------------
{
  const response = await route.fetch(new Request('http://localhost/api/session-view', { method: 'GET' }))
  const body = await response.json()
  assert.equal(body.ok, true)
  assert.equal(body.value.capabilities.sessionQuery, false)
}

// --- malformed body ----------------------------------------------------------
assert.equal((await post('not json')).body.error.code, 'session-view/bad-request')
assert.equal((await post({ op: 'nope' })).body.error.code, 'session-view/bad-request')

// --- titles ------------------------------------------------------------------
{
  let received
  services.sessionQuery = {
    async readTitleSnapshots(ids) {
      received = ids
      return [
        { sessionId: 'a', status: 'fulfilled', value: { title: { title: 'Worked', source: { kind: 'user' }, updatedAt: 7, messageSeqs: [1] } } },
        { sessionId: 'b', status: 'rejected', reason: new Error('x') },
        { sessionId: 'c', status: 'fulfilled', value: {} },
      ]
    },
    async listSessions() { return [] },
  }
  const result = await post({ op: 'titles', ids: ['a', 'b', 'c'] })
  assert.deepEqual(received, ['a', 'b', 'c'])
  assert.equal(result.body.ok, true)
  assert.deepEqual(result.body.value.items[0], { sessionId: 'a', title: 'Worked', source: 'user', updatedAt: 7, messageCount: 1 })
  assert.deepEqual(result.body.value.items[1], { sessionId: 'b', title: null, source: null, updatedAt: null, messageCount: 0 })
  assert.deepEqual(result.body.value.items[2], { sessionId: 'c', title: null, source: null, updatedAt: null, messageCount: 0 })
}

// --- search: mapping, clamping, conversations-only filters -------------------
{
  let seen
  services.sessionQuery = {
    async searchSessions(request) {
      seen = request
      return {
        items: [{
          header: { id: 's1' },
          live: true,
          persisted: true,
          bestMatch: { sessionId: 's1', seq: 4, type: 'user/message', time: 99, surface: 'current', snippet: 'the needle' },
        }],
        nextCursor: 'cursor-2',
      }
    },
  }
  const result = await post({ op: 'search', query: '  needle  ', limit: 5000 })
  assert.equal(seen.limit, 100, 'limit is clamped to the backend maximum')
  assert.equal(seen.cursor, undefined)
  assert.equal(seen.eventFilters, undefined, 'all content is searched by default')
  assert.deepEqual(result.body.value.items, [
    { sessionId: 's1', seq: 4, type: 'user/message', time: 99, surface: 'current', snippet: 'the needle', live: true },
  ])
  assert.equal(result.body.value.nextCursor, 'cursor-2')
  assert.equal(result.body.value.restarted, false)

  await post({ op: 'search', query: 'needle', conversationOnly: true })
  assert.deepEqual(seen.eventFilters, [
    { kind: 'type', values: ['user/message', 'assistant/message'] },
    { kind: 'surface', values: ['current'] },
  ])

  assert.equal((await post({ op: 'search', query: '   ' })).body.error.code, 'session-view/bad-request')
  assert.equal((await post({ op: 'search', query: 'x'.repeat(501) })).body.error.code, 'session-view/bad-request')
}

// --- search: stale cursor restarts from the head ----------------------------
{
  const calls = []
  services.sessionQuery = {
    async searchSessions(request) {
      calls.push(request.cursor ?? null)
      if (request.cursor !== undefined) {
        const error = new Error('stale')
        error.code = 'SESSION_QUERY_STALE_CURSOR'
        throw error
      }
      return { items: [], nextCursor: undefined }
    },
  }
  const result = await post({ op: 'search', query: 'x', cursor: 'old' })
  assert.deepEqual(calls, ['old', null])
  assert.equal(result.body.value.restarted, true)
  assert.equal(result.body.value.nextCursor, null)
}

// --- retitle: cold session, pinned title, and success ----------------------
{
  services.sessionTitle = { get: () => undefined, async refresh() { return undefined } }
  services.agents = { get: () => undefined }
  assert.equal((await post({ op: 'retitle', sessionId: 'cold' })).body.error.code, 'session-view/session-cold')

  const session = { id: 'hot' }
  services.agents = { get: () => ({ session }) }
  services.sessionTitle = {
    get: () => ({ title: 'Mine', source: { kind: 'user' } }),
    async refresh() { return { title: 'Model', source: { kind: 'provider' } } },
  }
  assert.equal((await post({ op: 'retitle', sessionId: 'hot' })).body.error.code, 'session-view/title-pinned')

  const forced = await post({ op: 'retitle', sessionId: 'hot', force: true })
  assert.equal(forced.body.ok, true)
  assert.deepEqual(forced.body.value, { title: 'Model', source: 'provider' })
}

console.log('host-smoke: all assertions passed')
