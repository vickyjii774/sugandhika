const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

// Public GET responses are cached briefly in this browser session. Admin and
// authenticated requests are never cached. Mutations invalidate the public cache.
const PUBLIC_CACHE_TTL_MS = 15_000;
const publicCache = new Map();
const inFlightPublicGets = new Map();
let cacheGeneration = 0;

function clearPublicCache() {
  cacheGeneration += 1;
  publicCache.clear();
  inFlightPublicGets.clear();
}

async function performRequest(method, endpoint, data = null, token = null) {
  const headers = {};

  if (token) headers.Authorization = `Bearer ${token}`;

  const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
  if (data !== null && method !== 'GET' && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const config = { method, headers };

  if (data !== null && method !== 'GET') {
    config.body = isFormData ? data : JSON.stringify(data);
  }

  const url = `${API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  let response;

  try {
    response = await fetch(url, config);
  } catch {
    throw new Error(`Cannot connect to the backend. Check API URL: ${API_URL}`);
  }

  const contentType = response.headers.get('content-type') || '';
  let result;

  if (contentType.includes('application/json')) {
    result = await response.json();
  } else {
    const bodyText = await response.text();
    result = { message: bodyText || 'Server returned an invalid response.' };
  }

  if (!response.ok) {
    throw new Error(result?.message || `Request failed with status ${response.status}`);
  }

  return result;
}

async function request(method, endpoint, data = null, token = null) {
  const isPublicGet =
    method === 'GET' &&
    !token &&
    !endpoint.startsWith('/admin') &&
    endpoint !== '/health';

  if (isPublicGet) {
    const url = `${API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const cached = publicCache.get(url);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    if (inFlightPublicGets.has(url)) {
      return inFlightPublicGets.get(url);
    }

    const requestGeneration = cacheGeneration;
    const pending = performRequest(method, endpoint, data, token)
      .then((result) => {
        // Do not let a GET started before an admin save repopulate the cache
        // with stale data after that save has invalidated it.
        if (requestGeneration === cacheGeneration) {
          publicCache.set(url, {
            value: result,
            expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS,
          });
        }
        return result;
      })
      .finally(() => {
        if (inFlightPublicGets.get(url) === pending) {
          inFlightPublicGets.delete(url);
        }
      });

    inFlightPublicGets.set(url, pending);
    return pending;
  }

  const result = await performRequest(method, endpoint, data, token);

  // Clear only after a successful write, so failed admin edits do not disturb
  // the currently cached public content.
  if (method !== 'GET') {
    clearPublicCache();
  }

  return result;
}

export const api = {
  get: (endpoint, token) => request('GET', endpoint, null, token),
  post: (endpoint, data, token) => request('POST', endpoint, data, token),
  put: (endpoint, data, token) => request('PUT', endpoint, data, token),
  patch: (endpoint, data, token) => request('PATCH', endpoint, data, token),
  delete: (endpoint, token) => request('DELETE', endpoint, null, token),
  upload: (endpoint, formData, token) => request('POST', endpoint, formData, token),
  uploadPut: (endpoint, formData, token) => request('PUT', endpoint, formData, token),
};

export default api;
