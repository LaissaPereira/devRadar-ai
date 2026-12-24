import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  createMockApi,
  createHttpApi,
  sampleProfile
} from '../src/lib/devradar/api.ts'


test('new signed-in user', async () => {
  const api = createMockApi(null)

  assert.equal(await api.getProfile(), null)

  await assert.rejects(
    api.feed(),
    { status: 403 }
  )

  await api.putProfile(sampleProfile)

  assert.equal(
    (await api.feed())[0].id,
    'mcp-db'
  )
})