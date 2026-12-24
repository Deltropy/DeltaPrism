import { parseChangelogMarkdown } from './changelog-parser'

// Only the fixed repository and a validated commit hash can form a link.
export function argusMarkdown(data: unknown) {
  if (!Array.isArray(data)) return ''
  const lines: string[] = []
  let day = ''
  for (const row of data.slice(0, 10)) {
    const date = row?.commit?.committer?.date
    const message = row?.commit?.message
    if (typeof row?.sha !== 'string' || !/^[a-f0-9]{40}$/.test(row.sha) ||
      typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(date) || typeof message !== 'string') continue
    const subject = message.split(/[\r\n]/)[0].replace(/[\[\]*`]/g, '').trim()
    if (!subject) continue
    if (date.slice(0, 10) !== day) {
      day = date.slice(0, 10)
      lines.push('', '### ' + day)
    }
    lines.push(`- [${row.sha.slice(0, 7)}](https://github.com/Deltropy/DeltaArgus/commit/${row.sha}) ${subject}`)
  }
  return lines.length ? ['## Unreleased', ...lines, ''].join('\n') : ''
}

export function parseArgusCommits(data: unknown) {
  return parseChangelogMarkdown(argusMarkdown(data))
}
