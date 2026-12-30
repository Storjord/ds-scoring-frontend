import { useState, type SubmitEvent } from 'react'
import { post } from './backend'

type Competition = { name: string; date: string; organizer: string }

// A date without a time is read as midnight UTC, so it is written in UTC too.
const dateFormat = new Intl.DateTimeFormat('nb-NO', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

export function CompetitionForm({
  onLoginEnded,
}: {
  onLoginEnded: () => void
}) {
  const [created, setCreated] = useState<Competition>()
  const [problem, setProblem] = useState<string>()
  const [waiting, setWaiting] = useState(false)

  // Any answer but the expected ones, or none. The backend may have saved it.
  function fail() {
    setProblem('Noe gikk galt. Stevnet kan likevel ha blitt opprettet.')
  }

  async function create(form: HTMLFormElement) {
    const response = await post(
      '/api/competitions',
      Object.fromEntries(new FormData(form)),
    )
    if (response.status === 401) {
      onLoginEnded()
    } else if (response.status === 400) {
      setProblem(
        'Navnet eller datoen ble ikke godtatt. Navnet må være på én linje og ha høyst 100 tegn.',
      )
    } else if (response.ok) {
      setCreated((await response.json()) as Competition)
      form.reset()
    } else {
      fail()
    }
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setProblem(undefined)
    setCreated(undefined)
    setWaiting(true)
    void create(event.currentTarget)
      .catch(fail)
      .finally(() => setWaiting(false))
  }

  return (
    <>
      <form onSubmit={submit}>
        {/* Text typed while waiting would be lost when the form is emptied. */}
        <fieldset disabled={waiting} className="flex min-w-0 flex-col gap-4">
          <h2 className="text-xl font-bold">Nytt stevne</h2>
          <label className="flex flex-col gap-1 font-semibold">
            Navn
            <input
              name="name"
              className="rounded-lg border border-slate-400 p-3 text-lg font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 font-semibold">
            Dato
            <input
              name="date"
              type="date"
              className="rounded-lg border border-slate-400 p-3 text-lg font-normal"
            />
          </label>
          <button className="rounded-lg bg-blue-700 px-4 py-3 text-lg font-semibold text-white hover:bg-blue-800 in-disabled:opacity-50">
            Opprett stevne
          </button>
        </fieldset>
      </form>
      {problem && (
        <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-900">
          {problem}
        </p>
      )}
      {created && (
        <section className="rounded-lg bg-green-100 p-3 text-green-900">
          <h2 className="font-bold">Stevnet er opprettet</h2>
          <p>{created.name}</p>
          <p>{dateFormat.format(new Date(created.date))}</p>
          <p>Arrangør: {created.organizer}</p>
        </section>
      )}
    </>
  )
}
