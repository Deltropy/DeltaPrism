import { expect, test } from 'vitest'
import {
  CHANGELOG_PRODUCTS,
  getDeltaprismChangelog,
  getDeltaseedChangelog,
  getProductChangelog,
  getSnapshotChangelog,
  parseChangelogMarkdown,
} from '../../src/lib/changelog'

test('bundled DeltaRAG Studio changelog snapshot includes the current release', () => {
  const released = getSnapshotChangelog().filter(entry => entry.released)
  expect(released[0]?.id).toBe('v0.3.8')
  expect(released.some(entry => entry.id === 'v0.3.5')).toBe(true)
})

test('bundled DeltaPrism changelog snapshot includes the current release', () => {
  const released = getDeltaprismChangelog().filter(entry => entry.released)
  expect(released[0]?.id).toBe('v0.2.2')
  expect(released[0]?.date).toBe('2026-12-24')
  expect(released.some(entry => entry.id === 'v0.1.9')).toBe(true)
})

test('bundled DeltaSeed changelog snapshot includes the current release', () => {
  const released = getDeltaseedChangelog().filter(entry => entry.released)
  expect(released[0]?.id).toBe('v0.1.0')
  expect(released[0]?.date).toBe('2026-12-17')
})

test('every product changelog is selectable and points at its own repository', () => {
  expect(CHANGELOG_PRODUCTS.map(product => product.id)).toEqual(['deltarag', 'deltaseed', 'deltaprism', 'argus'])
  for (const product of CHANGELOG_PRODUCTS) {
    if (product.id === 'argus') {
      expect(product.sourceUrl).toContain('api.github.com/repos/Deltropy/DeltaArgus/commits')
      expect(product.repositoryUrl).toBe('https://github.com/Deltropy/DeltaArgus/commits/main/')
      const [entry] = getProductChangelog(product)
      expect(entry.released).toBe(false)
      expect(entry.bodyHtml).toContain('https://github.com/Deltropy/DeltaArgus/commit/')
      continue
    }
    expect(product.sourceUrl).toContain(product.linkBase.split('/blob/')[0].replace('github.com', 'raw.githubusercontent.com'))
    expect(product.repositoryUrl.startsWith(product.linkBase)).toBe(true)
    expect(getProductChangelog(product).some(entry => entry.released)).toBe(true)
  }
})

test('changelog parser accepts em dash dates and repository-specific links', () => {
  const entries = parseChangelogMarkdown(
    '## v1.2.3 — 2026-12-19\n\n### Added\n\n- See [upgrade](deploy/upgrade.sql) and `code`.\n',
    'https://github.com/Deltropy/DeltaPrism/blob/main/',
  )
  expect(entries).toHaveLength(1)
  expect(entries[0]).toMatchObject({ name: '1.2.3', date: '2026-12-19', released: true, id: 'v1.2.3' })
  expect(entries[0].bodyHtml).toContain('https://github.com/Deltropy/DeltaPrism/blob/main/deploy/upgrade.sql')
  expect(entries[0].bodyHtml).toContain('<code>code</code>')
})
