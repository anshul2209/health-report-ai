/**
 * Parse markdown report into sections by ## headings.
 * Expected headings: Yearly health summary, Improvements, Potential concerns, Suggested lifestyle focus
 */

const SECTION_KEYS = [
  'yearly_summary',
  'improvements',
  'concerns',
  'lifestyle',
] as const

const SECTION_HEADINGS: Record<string, (typeof SECTION_KEYS)[number]> = {
  'yearly health summary': 'yearly_summary',
  'improvements': 'improvements',
  'potential concerns': 'concerns',
  'suggested lifestyle focus': 'lifestyle',
}

export type ReportSections = Partial<Record<(typeof SECTION_KEYS)[number], string>>

export function parseReportSections(markdown: string): ReportSections {
  const sections: ReportSections = {}
  const lines = markdown.split(/\r?\n/)
  let currentKey: (typeof SECTION_KEYS)[number] | null = null
  let currentContent: string[] = []

  function flush() {
    if (currentKey && currentContent.length > 0) {
      sections[currentKey] = currentContent.join('\n').trim()
    }
  }

  for (const line of lines) {
    const match = line.match(/^##\s+(.+)$/)
    if (match) {
      flush()
      const title = match[1].trim().toLowerCase()
      currentKey = SECTION_HEADINGS[title] ?? null
      currentContent = []
    } else if (currentKey) {
      currentContent.push(line)
    }
  }
  flush()

  return sections
}

const SECTION_LABELS: Record<(typeof SECTION_KEYS)[number], string> = {
  yearly_summary: 'Yearly health summary',
  improvements: 'Improvements',
  concerns: 'Potential concerns',
  lifestyle: 'Suggested lifestyle focus',
}

const SECTION_ICONS: Record<(typeof SECTION_KEYS)[number], string> = {
  yearly_summary: '📋',
  improvements: '📈',
  concerns: '⚠️',
  lifestyle: '💡',
}

export const REPORT_SECTION_LABELS = SECTION_LABELS
export const REPORT_SECTION_ICONS = SECTION_ICONS
/** Section key order; also ensures SECTION_KEYS is used as a value for eslint */
export const REPORT_SECTION_ORDER: readonly (typeof SECTION_KEYS)[number][] = SECTION_KEYS
