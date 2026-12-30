const CSRF_COOKIE = 'XSRF-TOKEN='

// Read for each call, since the backend can change it. With two cookies, the
// backend reads the first. With none this is empty, and the backend refuses the call.
function csrfToken() {
  return document.cookie
    .split('; ')
    .filter((cookie) => cookie.startsWith(CSRF_COOKIE))
    .slice(0, 1)
    .map((cookie) => cookie.slice(CSRF_COOKIE.length))
    .join()
}

export function post(path: string, body?: object) {
  return fetch(path, {
    method: 'POST',
    headers: {
      'X-XSRF-TOKEN': csrfToken(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
}
