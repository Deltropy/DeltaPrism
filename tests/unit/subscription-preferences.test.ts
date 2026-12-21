import { expect, test, vi } from 'vitest'
import { preferenceFields, readPreferences, wantsPost, topics, subscriberSelect } from '../../src/lib/subscription-preferences'
import { preferencesUrl, validPreferenceKey } from '../../src/lib/subscription-link'

test('legacy subscriptions retain all topics and preferences reject invalid values', () => {
  expect(readPreferences({}).categories).toHaveLength(topics.length)
  expect(preferenceFields({}, true)?.receive_product).toBe(true)
  for (const categories of [[], ['science', 'science'], ['unknown'], 'research']) {
    expect(preferenceFields({ locale: 'en', categories })).toBeNull()
  }
  expect(preferenceFields({locale:'en', categories:['science'], featuredOnly:'false'})).toBeNull()
})

test('only matching posts pass both category and featured filters', () => {
  const input = { categories:['research'], featuredOnly:true, locale:'en' }
  const fields = preferenceFields(input)!
  expect(readPreferences(fields)).toEqual(input)
  expect(wantsPost(fields, {category:'research', featured:true})).toBe(true)
  expect(wantsPost(fields, {category:'research', featured:false})).toBe(false)
  expect(wantsPost(fields, {category:'product', featured:true})).toBe(false)
})

test('management links are scoped to one subscription period', () => {
  vi.stubEnv('PAYLOAD_SECRET', 'local-test')
  try {
    const sub = { id: 1, email:'reader@example.org', requested:'2026-01-01' }
    const key = preferencesUrl('https://example.org', sub).split('#1.')[1]
    expect(validPreferenceKey(sub,key)).toBe(true)
    expect(validPreferenceKey({...sub, requested:'2026-02-01'},key)).toBe(false)
    expect(validPreferenceKey({...sub, id:2},key)).toBe(false)
  } finally { vi.unstubAllEnvs() }
})

test('backup and MCP projections preserve all preferences without including subscriber tokens',()=>{
  expect(subscriberSelect).toMatchObject({locale:true,featuredOnly:true})
  for(const {field} of topics) expect(subscriberSelect).toHaveProperty(field,true)
  expect(subscriberSelect).not.toHaveProperty('token')
})
