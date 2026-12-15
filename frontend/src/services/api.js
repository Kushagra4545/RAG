export async function requestApi(path, method = 'GET', body) {
  // Let the browser set the multipart boundary for file uploads.
  const sendJson = body && !(body instanceof FormData)
  const response = await fetch('/api' + path, {
    method,
    headers: sendJson ? { 'Content-Type': 'application/json' } : {},
    body: sendJson ? JSON.stringify(body) : body,
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw Error(data?.error || 'Could not reach the server. Try again.')
  return data
}
