import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { server } from './test/server'

test('the page renders', async () => {
  server.use(http.get('/api/me', () => new HttpResponse(null, { status: 401 })))
  document.body.innerHTML = '<div id="root"></div>'

  await import('./main')

  expect(
    await screen.findByRole('heading', { name: 'Stevneadministrasjon' }),
  ).toBeVisible()
})
