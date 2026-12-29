const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export async function apiRequest(endpoint, options = {}) {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE}${path}`;

  const config = {
    credentials: 'include', // Required for HttpOnly session cookies
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  if (config.body && typeof config.body !== 'string') {
    config.body = JSON.stringify(config.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    const err = new Error('Unable to reach the server. Please check that the API server is running.');
    err.status = 0;
    throw err;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(
      data?.message || (response.status >= 500 ? 'Server error. Please try again shortly.' : 'Request failed.')
    );
    err.status = response.status;
    err.fieldErrors = data?.fieldErrors || {};
    throw err;
  }

  return data;
}
