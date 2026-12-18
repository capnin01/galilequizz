export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('soc_token');
  const res = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    localStorage.removeItem('soc_token');
    localStorage.removeItem('soc_teacher');
    window.location.href = '/';
    throw new Error('Session expired. Please sign in again.');
  }
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}
