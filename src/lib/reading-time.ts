/**
 * Estimate reading time in minutes for mixed CJK + Latin Markdown/plain text.
 * Uses ~400 CJK characters/min and ~220 Latin words/min.
 */
export function estimateReadingMinutes(source?: string | null): number {
  if (!source || !source.trim()) return 1
  const stripped = source
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ')

  const cjk = (stripped.match(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g) || []).length
  const latin = stripped
    .replace(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length

  const minutes = cjk / 400 + latin / 220
  return Math.max(1, Math.min(240, Math.ceil(minutes)))
}
