// Server-only fetch wrapper for teracom-ai-backend. Route Handlers and Server
// Components call through here so the backend base URL and bearer token never
// reach the browser — see FRONTEND_ARCHITECTURE_V1.md §C.4.
if (typeof window !== 'undefined') {
  throw new Error('lib/api/client.js must only be used on the server.');
}

// Relative (not `@/...`) import so this module can also be loaded directly by
// the plain Node test runner (`npm test`), which doesn't understand Next.js's
// path aliases.
import { BACKEND_API_URL } from '../config.js';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function buildUrl(path, searchParams) {
  const url = new URL(`${BACKEND_API_URL}${path.startsWith('/') ? path : `/${path}`}`);

  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, value);
      }
    }
  }

  return url;
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// How long to wait for the backend's whole answer (W60, A-M13). A read ends a little before the 60 seconds
// the longest reading routes are given (maxDuration), so the page shows the error itself. Anything that
// changes something (an import, an upload, a payment step, writing by the AI) can rightly run for minutes and
// must not be reported as failed while it is still working, so it stops only just before Node's own five
// minute limit. Streamed answers (Tera's words, file downloads) do not come through here.
export const READ_LIMIT_MS = 55_000;
export const WRITE_LIMIT_MS = 290_000;

// Next.js does not share one page's repeated reads when they carry an abort signal, so this races a timer.
async function withinLimit(work, method) {
  const reads = method === 'GET' || method === 'HEAD';
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new ApiError(
      reads
        ? 'The Teracom AI backend did not answer in time. Try again in a moment.'
        : 'The Teracom AI backend did not answer in time. The change may still have been made: check before trying again.',
      0,
      { cause: 'timeout' },
    )), reads ? READ_LIMIT_MS : WRITE_LIMIT_MS);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Call the Teracom AI backend. Throws ApiError for both network failures
 * and no answer in time (status 0) and non-2xx responses (status = the HTTP status code), so
 * callers can branch on `error.status` without inspecting error strings.
 */
export async function backendFetch(path, options = {}) {
  return withinLimit(send(path, options), options.method || 'GET');
}

async function send(path, options) {
  const { method = 'GET', token, body, searchParams, cache = 'no-store', revalidate, tags, headers: extraHeaders } = options;

  const url = buildUrl(path, searchParams);

  // Multipart bodies (Package 4's document upload, POST /upload/) are passed
  // as a FormData instance — sent as-is, with no Content-Type header, so
  // fetch sets the multipart boundary itself. Every other caller still sends
  // a plain object, JSON-stringified as before.
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers = { Accept: 'application/json' };
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  // Commerce-to-Licensing Lifecycle Automation, Phase 1 — the Stripe
  // webhook handler has no user session token to send, only a shared
  // service secret (X-Internal-Service-Token); `headers` lets a caller
  // add that without every other caller needing to know about it.
  if (extraHeaders) Object.assign(headers, extraHeaders);

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      ...(revalidate ? { next: { revalidate, ...(tags ? { tags } : {}) } } : { cache }),
    });
  } catch (cause) {
    throw new ApiError('Unable to reach the Teracom AI backend.', 0, {
      cause: cause instanceof Error ? cause.message : String(cause),
    });
  }

  const text = await response.text();
  const data = text ? safeJsonParse(text) : null;

  if (!response.ok) {
    const detail = data && (data.detail || data.error);
    const message = typeof detail === 'string' ? detail : response.statusText || 'Request failed';

    throw new ApiError(message, response.status, {
      retryAfter: response.headers.get('Retry-After'),
      body: data,
    });
  }

  return data;
}
