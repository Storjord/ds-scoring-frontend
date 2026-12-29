import { setupServer } from 'msw/node'

/** Fakes the backend at the HTTP boundary. Each test adds the answers it needs. */
export const server = setupServer()
