import { backendFetch } from './client.js'

export async function fetchSalesSummary(token, params = {}) {
  const searchParams = new URLSearchParams()
  if (params.range) searchParams.append('range', params.range)
  if (params.start) searchParams.append('start', params.start)
  if (params.end) searchParams.append('end', params.end)
  if (params.compare) searchParams.append('compare', params.compare)
  if (params.bucket) searchParams.append('bucket', params.bucket)

  return backendFetch('/staff/sales/summary', { token, searchParams })
}

export async function fetchSalesOrders(token, params = {}) {
  const searchParams = new URLSearchParams()
  if (params.range) searchParams.append('range', params.range)
  if (params.start) searchParams.append('start', params.start)
  if (params.end) searchParams.append('end', params.end)
  if (params.q) searchParams.append('q', params.q)
  if (params.skip) searchParams.append('skip', params.skip)
  if (params.limit) searchParams.append('limit', params.limit)

  return backendFetch('/staff/sales/orders', { token, searchParams })
}

// Sales > Research (backend services/sales_research.py, 30 November 2026).
export async function fetchSalesResearch(token) {
  return backendFetch('/staff/sales/research', { token })
}

export async function startSalesResearch(token, body) {
  return backendFetch('/staff/sales/research', { token, method: 'POST', body })
}

export async function fetchSalesResearchRun(token, id) {
  return backendFetch('/staff/sales/research/' + id, { token })
}

export async function deleteSalesResearch(token, id) {
  return backendFetch('/staff/sales/research/' + id, { token, method: 'DELETE' })
}
