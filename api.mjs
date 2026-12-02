const QUERY_STATEMENTS = /^(?:SELECT|WITH|SHOW|DESCRIBE|DESC|EXPLAIN|LIST)\b/i

export function isQueryStatement(sql) {
  const statement = String(sql || '').replace(/^(?:\s*(?:--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)\s*)+/, '').trimStart()
  return QUERY_STATEMENTS.test(statement)
}

export function endpointFor(settings, action) {
  const model = settings.model === 'table' ? 'table' : 'tree'
  const prefix = model === 'table' ? '/rest/table/v1' : '/rest/v2'
  const protocol = String(settings.protocol || 'http').replace(/:\/\/$/, '')
  const host = String(settings.host || '').trim().replace(/^https?:\/\//i, '').replace(/\/$/, '')
  const port = String(settings.port || '18080').trim()
  return `${protocol}://${host}:${port}${prefix}/${action}`
}

export function normalizeQueryResponse(response, model = 'tree') {
  const hasQueryData = response && (response.values !== undefined || response.column_names !== undefined || response.columnNames !== undefined || response.expressions !== undefined)
  const body = !hasQueryData && response && response.data && typeof response.data === 'object' ? response.data : response || {}
  const columns = (Array.isArray(body.column_names) && body.column_names.length ? body.column_names : null)
    || (Array.isArray(body.columnNames) && body.columnNames.length ? body.columnNames : null)
    || (Array.isArray(body.expressions) && body.expressions.length ? body.expressions : null)
    || body.columns || []
  const labels = columns.map((column) => (typeof column === 'string' ? column : column.name || column.label || String(column)))
  const values = Array.isArray(body.values) ? body.values : []
  let rows = []

  if (model === 'table') {
    rows = values.map((row) => Array.isArray(row) ? row : [row])
  } else if (labels.length > 0) {
    const rowCount = Array.isArray(body.timestamps) ? body.timestamps.length : Math.max(0, ...values.map((column) => Array.isArray(column) ? column.length : 0))
    rows = Array.from({ length: rowCount }, (_, rowIndex) => labels.map((_, columnIndex) => values[columnIndex] && values[columnIndex][rowIndex] !== undefined ? values[columnIndex][rowIndex] : null))
    if (Array.isArray(body.timestamps) && body.timestamps.length === rowCount) {
      labels.unshift('Time')
      rows = rows.map((row, rowIndex) => [body.timestamps[rowIndex], ...row])
    }
  }

  return {
    columns: labels,
    data: rows.map((row) => Object.fromEntries(labels.map((label, index) => [label, row[index]]))),
  }
}

export async function executeQuery(settings, sql, fetcher = fetch) {
  if (!String(sql || '').trim()) throw new Error('Enter a statement before running it.')
  const query = isQueryStatement(sql)
  const model = settings.model === 'table' ? 'table' : 'tree'
  const action = query ? 'query' : 'nonQuery'
  const body = { sql }
  if (model === 'table') body.database = settings.database || ''

  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' }
  if (settings.username || settings.password) headers.Authorization = `Basic ${btoa(`${settings.username || ''}:${settings.password || ''}`)}`

  let response
  try {
    response = await fetcher(endpointFor(settings, action), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Unable to reach the endpoint. Check the address and browser network access.')
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error(`The endpoint returned an invalid response (${response.status}).`)
  }
  if (!response.ok || (result.code !== undefined && Number(result.code) !== 200)) {
    throw new Error(result.message || result.desc || `Request failed (${response.status}).`)
  }
  if (!query) return { columns: [], data: [], message: result.message || 'Statement completed.' }
  return { ...normalizeQueryResponse(result, model), message: result.message || '' }
}
