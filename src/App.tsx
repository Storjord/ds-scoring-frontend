import { useEffect, useRef, useState } from 'react'
import { post } from './backend'
import { CompetitionForm } from './CompetitionForm'

type Account = { name: string }

type View =
  { is: 'loggedOut'; message?: string } | { is: 'loggedIn'; account: Account }

function loginWasRefused() {
  return new URLSearchParams(window.location.search).get('login') === 'refused'
}

export function App() {
  const [view, setView] = useState<View>()
  const [failed, setFailed] = useState(false)
  const asked = useRef(false)

  // Any answer but the expected ones, or none, such as with no network.
  function fail() {
    setFailed(true)
  }

  async function load() {
    const refused = loginWasRefused()
    // So a reload or a later logout doesn't show the refusal again.
    window.history.replaceState(null, document.title, window.location.pathname)

    const response = await fetch('/api/me')
    if (response.status === 401) {
      setView({
        is: 'loggedOut',
        message: refused ? 'Innloggingen ble avvist.' : undefined,
      })
    } else if (response.ok) {
      const account = (await response.json()) as Account
      setView({ is: 'loggedIn', account })
    } else {
      fail()
    }
  }

  // Once per visit, also in StrictMode, which runs effects twice.
  useEffect(() => {
    if (asked.current) return
    asked.current = true
    load().catch(fail)
  })

  function loginEnded() {
    setFailed(false)
    setView({
      is: 'loggedOut',
      message: 'Du er logget ut. Logg inn på nytt.',
    })
  }

  async function logOut() {
    setFailed(false)
    const response = await post('/api/logout')
    if (response.status === 401) {
      loginEnded()
    } else if (response.ok) {
      setView({ is: 'loggedOut' })
    } else {
      fail()
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6 text-slate-900">
      <h1 className="text-3xl font-bold">Stevneadministrasjon</h1>
      {failed && (
        <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-900">
          Noe gikk galt. Prøv igjen.
        </p>
      )}
      {view?.is === 'loggedOut' && (
        <>
          {view.message && (
            <p
              role="alert"
              className="rounded-lg bg-amber-100 p-3 text-amber-900"
            >
              {view.message}
            </p>
          )}
          <a
            href="/oauth2/authorization/google"
            className="rounded-lg bg-blue-700 px-4 py-3 text-center text-lg font-semibold text-white hover:bg-blue-800"
          >
            Logg inn med Google
          </a>
        </>
      )}
      {view?.is === 'loggedIn' && (
        <>
          <p>Logget inn som {view.account.name}</p>
          <CompetitionForm onLoginEnded={loginEnded} />
          <button
            type="button"
            className="rounded-lg border border-slate-400 px-4 py-3 text-lg font-semibold hover:bg-slate-100"
            onClick={() => void logOut().catch(fail)}
          >
            Logg ut
          </button>
        </>
      )}
    </main>
  )
}
