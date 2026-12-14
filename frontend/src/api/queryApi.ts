import { config } from '../config'
import type { QueryRequest, QueryResponse } from '../types/api'
import { authedRequest } from './client'
import { parseQueryResponse } from './parsers'

const QUERY_TIMEOUT_MS = 180_000

export async function submitQuery(
  request: QueryRequest,
  signal?: AbortSignal,
): Promise<QueryResponse> {
  const data = await authedRequest({
    method: 'POST',
    path: config.queryPath,
    body: request,
    timeoutMs: QUERY_TIMEOUT_MS,
    signal,
  })
  return parseQueryResponse(data)
}
