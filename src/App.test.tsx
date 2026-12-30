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

async function fillInAndCreate(name = 'Vinterstevnet', date = '2027-01-16') {
  await userEvent.type(await screen.findByLabelText('Navn'), name)
  await userEvent.type(screen.getByLabelText('Dato'), date)
  await userEvent.click(screen.getByRole('button', { name: 'Opprett stevne' }))
}

test('R30 an account creates a competition and sees it with its organizer', async () => {
  loggedIn()
  document.cookie = 'XSRF-TOKEN=token-1'
  const received: unknown[] = []
  server.use(
    http.post('/api/competitions', async ({ request }) => {
      received.push({
        token: request.headers.get('X-XSRF-TOKEN'),
        type: request.headers.get('Content-Type'),
        body: await request.json(),
      })
      return HttpResponse.json(
        {
          id: '5f0c4a52-6a3e-4a0e-9d53-0d8f6f1c2b11',
          name: 'Vinterstevnet',
          date: '2027-01-16',
          organizer: 'Ada Arrangør',
        },
        { status: 201 },
      )
    }),
  )
  render(<App />)

  await fillInAndCreate()

  expect(await screen.findByText('Stevnet er opprettet')).toBeVisible()
  expect(screen.getByText('Vinterstevnet')).toBeVisible()
  expect(screen.getByText('16. januar 2027')).toBeVisible()
  expect(screen.getByText('Arrangør: Ada Arrangør')).toBeVisible()
  expect(received).toEqual([
    {
      token: 'token-1',
      type: 'application/json',
      body: { name: 'Vinterstevnet', date: '2027-01-16' },
    },
  ])
})

function creates(answer: () => Response | Promise<Response>) {
  server.use(http.post('/api/competitions', answer))
}

function created(name = 'Vinterstevnet') {
  return HttpResponse.json(
    { name, date: '2027-01-16', organizer: 'Ada Arrangør' },
    { status: 201 },
  )
}

test('R30 the form is emptied after a competition is created', async () => {
  loggedIn()
  creates(() => created())
  render(<App />)

  await fillInAndCreate()

  await screen.findByText('Stevnet er opprettet')
  expect(screen.getByLabelText('Navn')).toHaveValue('')
  expect(screen.getByLabelText('Dato')).toHaveValue('')
})

const REFUSED =
  'Navnet eller datoen ble ikke godtatt. Navnet må være på én linje og ha høyst 100 tegn.'

test('R30 a refused name or date says so, and the form stays filled in', async () => {
  loggedIn()
  creates(() => HttpResponse.json({ status: 400 }, { status: 400 }))
  render(<App />)

  await fillInAndCreate()

  expect(await screen.findByRole('alert')).toHaveTextContent(REFUSED)
  expect(screen.getByLabelText('Navn')).toHaveValue('Vinterstevnet')
  expect(screen.getByLabelText('Dato')).toHaveValue('2027-01-16')
  expect(screen.queryByText('Stevnet er opprettet')).not.toBeInTheDocument()
})

test.each([
  [
    'the backend fails',
    () => HttpResponse.json({ status: 500 }, { status: 500 }),
  ],
  ['there is no network', () => HttpResponse.error()],
  ['the answer is not from the backend', () => HttpResponse.html('<p>Hei</p>')],
])(
  'R30 the competition may still have been created when %s, and the form stays filled in',
  async (_, answer) => {
    loggedIn()
    creates(answer)
    render(<App />)

    await fillInAndCreate()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Noe gikk galt. Stevnet kan likevel ha blitt opprettet.',
    )
    expect(screen.getByLabelText('Navn')).toHaveValue('Vinterstevnet')
    expect(screen.getByLabelText('Dato')).toHaveValue('2027-01-16')
    expect(screen.queryByText('Stevnet er opprettet')).not.toBeInTheDocument()
  },
)

test('R7 creating a competition after the login has ended goes back to the login link and says so', async () => {
  loggedIn()
  creates(() => new HttpResponse(null, { status: 401 }))
  render(<App />)

  await fillInAndCreate()

  expect(
    await screen.findByText('Du er logget ut. Logg inn på nytt.'),
  ).toBeVisible()
  expect(
    screen.getByRole('link', { name: 'Logg inn med Google' }),
  ).toBeVisible()
  expect(screen.queryByLabelText('Navn')).not.toBeInTheDocument()
})

test('R30 the form is disabled while waiting for the answer', async () => {
  loggedIn()
  let answer = () => {}
  const waiting = new Promise<void>((resolve) => (answer = resolve))
  creates(async () => {
    await waiting
    return created()
  })
  render(<App />)

  await fillInAndCreate()

  const button = screen.getByRole('button', { name: 'Opprett stevne' })
  expect(button).toBeDisabled()
  expect(screen.getByLabelText('Navn')).toBeDisabled()
  expect(screen.getByLabelText('Dato')).toBeDisabled()
  answer()
  await screen.findByText('Stevnet er opprettet')
  expect(button).toBeEnabled()
})

test('R30 creating works after a refusal, and the refusal is gone', async () => {
  loggedIn()
  creates(() => created())
  server.use(
    http.post(
      '/api/competitions',
      () => HttpResponse.json({ status: 400 }, { status: 400 }),
      { once: true },
    ),
  )
  render(<App />)
  await fillInAndCreate()
  await screen.findByText(REFUSED)

  await userEvent.click(screen.getByRole('button', { name: 'Opprett stevne' }))

  await screen.findByText('Stevnet er opprettet')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

// jsdom never loads a page, so this checks that the browser is told not to.
test("R30 creating a competition doesn't reload the page", async () => {
  loggedIn()
  creates(() => created())
  const stopped: boolean[] = []
  window.addEventListener(
    'submit',
    (event) => stopped.push(event.defaultPrevented),
    { once: true },
  )
  render(<App />)

  await fillInAndCreate()

  await screen.findByText('Stevnet er opprettet')
  expect(stopped).toEqual([true])
})

test('R30 a refusal is not shown next to the competition created before it', async () => {
  loggedIn()
  creates(() => HttpResponse.json({ status: 400 }, { status: 400 }))
  server.use(http.post('/api/competitions', () => created(), { once: true }))
  render(<App />)
  await fillInAndCreate()
  await screen.findByText('Stevnet er opprettet')

  await fillInAndCreate('Hostcupen')

  expect(await screen.findByText(REFUSED)).toBeVisible()
  expect(screen.queryByText('Stevnet er opprettet')).not.toBeInTheDocument()
})

test('R7 an ended login is the only message, also after a failed logout', async () => {
  loggedIn()
  creates(() => new HttpResponse(null, { status: 401 }))
  server.use(
    http.post('/api/logout', () => new HttpResponse(null, { status: 500 })),
  )
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Logg ut' }))
  await screen.findByText('Noe gikk galt. Prøv igjen.')

  await fillInAndCreate()

  await screen.findByText('Du er logget ut. Logg inn på nytt.')
  expect(
    screen.queryByText('Noe gikk galt. Prøv igjen.'),
  ).not.toBeInTheDocument()
})
