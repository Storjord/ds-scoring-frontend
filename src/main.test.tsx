import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'

test('the page renders', async () => {
  document.body.innerHTML = '<div id="root"></div>'

  await import('./main')

  expect(
    await screen.findByRole('heading', { name: 'Poengføring' }),
  ).toBeVisible()
})
