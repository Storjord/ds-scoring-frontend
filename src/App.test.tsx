import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { App } from './App'
import { server } from './test/server'

function notLoggedIn() {
  server.use(http.get('/api/me', () => new HttpResponse(null, { status: 401 })))
}

function loggedIn() {
  server.use(
    http.get('/api/me', () =>
      HttpResponse.json({
        name: 'Ada Arrangør',
        email: 'arrangor@skive.example',
      }),
    ),
  )
}

test('R7 without a login the page shows "Logg inn med Google"', async () => {
  notLoggedIn()

  render(<App />)

  expect(
    await screen.findByRole('link', { name: 'Logg inn med Google' }),
  ).toHaveAttribute('href', '/oauth2/authorization/google')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test("R7 after login the page shows the account's name", async () => {
  loggedIn()

  render(<App />)

  expect(await screen.findByText('Logget inn som Ada Arrangør')).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Logg inn med Google' }),
  ).not.toBeInTheDocument()
})

test('R7 a refused login shows that it was refused', async () => {
  window.history.replaceState(null, '', '/?login=refused')
  notLoggedIn()

  render(<App />)

  expect(await screen.findByText('Innloggingen ble avvist.')).toBeVisible()
  expect(
    screen.getByRole('link', { name: 'Logg inn med Google' }),
  ).toBeVisible()
})

test('R7 a refused login is shown once, not again after a reload', async () => {
  window.history.replaceState(null, '', '/?login=refused')
  notLoggedIn()
  const { unmount } = render(<App />)
  await screen.findByText('Innloggingen ble avvist.')

  unmount()
  render(<App />)

  await screen.findByRole('link', { name: 'Logg inn med Google' })
  expect(screen.queryByText('Innloggingen ble avvist.')).not.toBeInTheDocument()
})

test('R7 logging out sends the CSRF token and goes back to the login link', async () => {
  loggedIn()
  document.cookie = 'theme=dark'
  document.cookie = 'XSRF-TOKEN=token-1'
  const tokens: (string | null)[] = []
  server.use(
    http.post('/api/logout', ({ request }) => {
      tokens.push(request.headers.get('X-XSRF-TOKEN'))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: 'Logg ut' }))

  expect(
    await screen.findByRole('link', { name: 'Logg inn med Google' }),
  ).toBeVisible()
  expect(tokens).toEqual(['token-1'])
  expect(screen.queryByText(/Du er logget ut/)).not.toBeInTheDocument()
  expect(screen.queryByText(/Logget inn som/)).not.toBeInTheDocument()
})

// Another app on the host's shared domain can plant one. The browser lists the
// cookies in the same order to the page and to the backend, which reads the first.
test('R7 with two CSRF cookies, logging out sends the first', async () => {
  window.history.replaceState(null, '', '/stevne')
  document.cookie = 'XSRF-TOKEN=second; path=/'
  document.cookie = 'XSRF-TOKEN=first; path=/stevne'
  loggedIn()
  const tokens: (string | null)[] = []
  server.use(
    http.post('/api/logout', ({ request }) => {
      tokens.push(request.headers.get('X-XSRF-TOKEN'))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: 'Logg ut' }))
  await screen.findByRole('link', { name: 'Logg inn med Google' })

  expect(document.cookie).toMatch(/=first; .*=second/)
  expect(tokens).toEqual(['first'])
})

test('R7 a login that has ended goes back to the login link and says so', async () => {
  loggedIn()
  server.use(
    http.post('/api/logout', () => new HttpResponse(null, { status: 401 })),
  )
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: 'Logg ut' }))

  expect(
    await screen.findByText('Du er logget ut. Logg inn på nytt.'),
  ).toBeVisible()
  expect(
    screen.getByRole('link', { name: 'Logg inn med Google' }),
  ).toBeVisible()
})

test.each([
  ['the backend fails', () => new HttpResponse(null, { status: 500 })],
  ['there is no network', () => HttpResponse.error()],
])('R7 a logout stays logged in and says so when %s', async (_, answer) => {
  loggedIn()
  server.use(http.post('/api/logout', answer))
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: 'Logg ut' }))

  expect(await screen.findByText('Noe gikk galt. Prøv igjen.')).toBeVisible()
  expect(screen.getByText('Logget inn som Ada Arrangør')).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Logg inn med Google' }),
  ).not.toBeInTheDocument()
})

test.each([
  [
    'the backend fails',
    () => HttpResponse.json({ status: 500 }, { status: 500 }),
  ],
  ['there is no network', () => HttpResponse.error()],
  ['the answer is not from the backend', () => HttpResponse.html('<p>Hei</p>')],
])('R7 the page says so, with no login link, when %s', async (_, answer) => {
  server.use(http.get('/api/me', answer))

  render(<App />)

  expect(await screen.findByText('Noe gikk galt. Prøv igjen.')).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Logg inn med Google' }),
  ).not.toBeInTheDocument()
  expect(screen.queryByText(/Logget inn som/)).not.toBeInTheDocument()
})

test('R7 logging out works after a failed try, and the failure is gone', async () => {
  loggedIn()
  server.use(
    http.post('/api/logout', () => new HttpResponse(null, { status: 500 }), {
      once: true,
    }),
    http.post('/api/logout', () => new HttpResponse(null, { status: 204 })),
  )
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Logg ut' }))
  await screen.findByText('Noe gikk galt. Prøv igjen.')

  await userEvent.click(screen.getByRole('button', { name: 'Logg ut' }))

  await screen.findByRole('link', { name: 'Logg inn med Google' })
  expect(
    screen.queryByText('Noe gikk galt. Prøv igjen.'),
  ).not.toBeInTheDocument()
})

test('R7 the page asks who is logged in only once', async () => {
  let asked = 0
  server.use(
    http.get('/api/me', () => {
      asked++
      return HttpResponse.json({ name: 'Ada Arrangør' })
    }),
    http.post('/api/logout', () => new HttpResponse(null, { status: 204 })),
  )
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: 'Logg ut' }))
  await screen.findByRole('link', { name: 'Logg inn med Google' })

  expect(asked).toBe(1)
})
