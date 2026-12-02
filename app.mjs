import { executeQuery } from './api.mjs'

const element = (id) => document.getElementById(id)
const controls = ['protocol', 'host', 'port', 'model', 'username', 'password', 'database']
const status = element('status')
const runButton = element('run-query')
const table = element('results-table')
const emptyState = element('empty-state')
const summary = element('result-summary')
let currentRows = []

function getSettings() {
  return Object.fromEntries(controls.map((id) => [id, id === 'password' ? element(id).value : element(id).value.trim()]))
}

function setStatus(text, state = '') {
  status.textContent = text
  status.dataset.state = state
}

function renderResults(columns, rows) {
  currentRows = rows
  table.replaceChildren()
  if (!columns.length) {
    table.hidden = true
    emptyState.hidden = false
    emptyState.querySelector('p').textContent = 'Statement completed with no rows to display.'
    summary.textContent = '0 rows'
    element('download-csv').disabled = true
    return
  }

  const head = document.createElement('thead')
  const headerRow = document.createElement('tr')
  for (const column of columns) {
    const cell = document.createElement('th')
    cell.textContent = column
    headerRow.append(cell)
  }
  head.append(headerRow)
  const body = document.createElement('tbody')
  for (const row of rows) {
    const rowElement = document.createElement('tr')
    for (const column of columns) {
      const cell = document.createElement('td')
      const value = row[column]
      cell.textContent = value === null || value === undefined ? '' : String(value)
      rowElement.append(cell)
    }
    body.append(rowElement)
  }
  table.append(head, body)
  table.hidden = false
  emptyState.hidden = true
  summary.textContent = `${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`
  element('download-csv').disabled = rows.length === 0
}

async function run(sql = element('sql').value) {
  runButton.disabled = true
  setStatus('Running', 'busy')
  summary.textContent = 'Waiting for response…'
  try {
    const result = await executeQuery(getSettings(), sql)
    renderResults(result.columns, result.data)
    setStatus('Success', 'success')
  } catch (error) {
    currentRows = []
    setStatus('Error', 'error')
    summary.textContent = error.message
    table.hidden = true
    emptyState.hidden = false
    emptyState.querySelector('p').textContent = error.message
    element('download-csv').disabled = true
  } finally {
    runButton.disabled = false
  }
}

function downloadCsv() {
  const columns = [...table.querySelectorAll('thead th')].map((cell) => cell.textContent)
  const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const lines = [columns.map(escapeCell).join(','), ...currentRows.map((row) => columns.map((column) => escapeCell(row[column])).join(','))]
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'query-results.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

element('model').addEventListener('change', () => {
  element('database-field').hidden = element('model').value !== 'table'
})
runButton.addEventListener('click', () => run())
element('check-connection').addEventListener('click', async () => {
  setStatus('Checking', 'busy')
  try {
    await executeQuery(getSettings(), 'SHOW DATABASES')
    setStatus('Connected', 'success')
  } catch (error) {
    setStatus('Error', 'error')
    summary.textContent = error.message
  }
})
element('download-csv').addEventListener('click', downloadCsv)
element('sql').addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') run()
})

for (const id of controls) element(id).addEventListener('change', () => setStatus('Ready'))
element('host').addEventListener('input', () => setStatus('Ready'))
