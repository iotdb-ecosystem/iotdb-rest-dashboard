import assert from 'node:assert/strict'
import test from 'node:test'
import { endpointFor, executeQuery, isQueryStatement, normalizeQueryResponse } from '../api.mjs'

test('selects REST routes for hierarchical and table models', () => {
  assert.equal(endpointFor({ protocol: 'https', host: 'db.example', port: '18080' }, 'query'), 'https://db.example:18080/rest/v2/query')
  assert.equal(endpointFor({ protocol: 'http', host: 'db.example', port: '18080', model: 'table' }, 'nonQuery'), 'http://db.example:18080/rest/table/v1/nonQuery')
  assert.equal(endpointFor({ protocol: 'http', host: 'http://db.example/', port: '' }, 'query'), 'http://db.example:18080/rest/v2/query')
})

test('recognizes query statements after leading comments', () => {
  assert.equal(isQueryStatement('/* note */ -- comment\nSELECT 1'), true)
  assert.equal(isQueryStatement('CREATE DATABASE factory'), false)
})

test('maps hierarchical column vectors and timestamps', () => {
  const result = normalizeQueryResponse({
    expressions: ['factory.sensor.alpha', 'factory.sensor.beta'],
    timestamps: [100, 200],
    values: [[20.5, 21], [50, 51]],
  })
  assert.deepEqual(result.columns, ['Time', 'factory.sensor.alpha', 'factory.sensor.beta'])
  assert.deepEqual(result.data, [
    { Time: 100, 'factory.sensor.alpha': 20.5, 'factory.sensor.beta': 50 },
    { Time: 200, 'factory.sensor.alpha': 21, 'factory.sensor.beta': 51 },
  ])
})

test('maps table rows and attaches database context to requests', async () => {
  let request
  const response = await executeQuery({ host: 'localhost', model: 'table', database: 'factory' }, 'SELECT * FROM sensors', async (url, options) => {
    request = { url, options }
    return { ok: true, status: 200, json: async () => ({ code: 200, column_names: ['time', 'temperature'], values: [[100, 20.5], [200, 21]] }) }
  })
  assert.equal(request.url, 'http://localhost:18080/rest/table/v1/query')
  assert.deepEqual(JSON.parse(request.options.body), { sql: 'SELECT * FROM sensors', database: 'factory' })
  assert.deepEqual(response.data, [{ time: 100, temperature: 20.5 }, { time: 200, temperature: 21 }])
})

test('sends basic authentication and reports application errors', async () => {
  let request
  await assert.rejects(executeQuery({ host: 'localhost', username: 'reader', password: 'secret' }, 'SELECT 1', async (_url, options) => {
    request = options
    return { ok: true, status: 200, json: async () => ({ code: 601, message: 'Statement rejected' }) }
  }), /Statement rejected/)
  assert.equal(request.headers.Authorization, `Basic ${btoa('reader:secret')}`)
})

test('reports transport failures and non-query completion', async () => {
  await assert.rejects(executeQuery({ host: 'localhost' }, 'SELECT 1', async () => { throw new Error('offline') }), /Unable to reach/)
  const result = await executeQuery({ host: 'localhost' }, 'CREATE DATABASE factory', async () => ({ ok: true, status: 200, json: async () => ({ code: 200, message: 'Done' }) }))
  assert.deepEqual(result, { columns: [], data: [], message: 'Done' })
})
