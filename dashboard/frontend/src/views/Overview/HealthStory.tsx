import type { TestDataPoint } from '../../hooks/useHealthData'
import { classifyStatus } from '../../utils/classify'
import { getTrendTakeawayKey } from '../../utils/trendTakeaway'
import { sortPointsByDate } from '../../utils/dateSort'
import { UP_IS_GOOD } from '../../utils/metricGroups'

interface StoryLine {
  type: 'improved' | 'worsened' | 'above' | 'below' | 'stable'
  metricName: string
  text: string
}

const DISPLAY_NAMES: Record<string, string> = {
  'HDL Cholesterol': 'HDL cholesterol',
  'LDL Cholesterol, Direct': 'LDL cholesterol',
  'SGPT (ALT), Serum': 'Liver enzyme (ALT)',
  'Vitamin D, 25 Hydroxy': 'Vitamin D',
  'HbA1c (Glycated Haemoglobin)': 'HbA1c',
  'HbA1c (Glycated Haemoglobin) (HPLC Method)': 'HbA1c',
  'FERRITIN SERUM': 'Ferritin',
  'Creatinine': 'Creatinine',
  'Triglyceride': 'Triglycerides',
  'Uric Acid, Serum': 'Uric acid',
}

function displayName(name: string): string {
  return DISPLAY_NAMES[name] ?? name
}

interface Props {
  trendableData: Record<string, TestDataPoint[]>
  metricNames: string[]
  yearCount: number
}

export function buildHealthStoryLines(
  trendableData: Record<string, TestDataPoint[]>,
  metricNames: string[]
): StoryLine[] {
  const lines: StoryLine[] = []
  const considered = new Set<string>()

  metricNames.forEach(name => {
    const points = trendableData[name]
    if (!points || points.length < 2) return
    const sorted = sortPointsByDate(points)
    const latest = sorted[sorted.length - 1]
    const prev = sorted[0]
    const status = classifyStatus(String(latest.value), latest.ref, '')
    const upIsGood = UP_IS_GOOD.has(name)
    const key = getTrendTakeawayKey(status, latest.value, prev.value, upIsGood)
    const shortName = displayName(name)

    if (status === 'high' && !considered.has(`${name}-high`)) {
      considered.add(`${name}-high`)
      lines.push({ type: 'above', metricName: name, text: `${shortName} is above the usual range` })
      return
    }
    if (status === 'low' && !considered.has(`${name}-low`)) {
      considered.add(`${name}-low`)
      lines.push({ type: 'below', metricName: name, text: `${shortName} is below the usual range` })
      return
    }
    if (key === 'improving' && !considered.has(`${name}-improve`)) {
      considered.add(`${name}-improve`)
      lines.push({ type: 'improved', metricName: name, text: `Your ${shortName} improved` })
      return
    }
    if (key === 'degrading' && !considered.has(`${name}-degrade`)) {
      considered.add(`${name}-degrade`)
      lines.push({ type: 'worsened', metricName: name, text: `Your ${shortName} has increased` })
      return
    }
  })

  return lines.slice(0, 6)
}

export default function HealthStory({ trendableData, metricNames, yearCount }: Props) {
  const lines = buildHealthStoryLines(trendableData, metricNames)
  if (lines.length === 0) return null

  return (
    <section className="overview-v2-story" aria-label="Your health over time">
      <h3 className="overview-v2-section-title">Your health over time</h3>
      <p className="overview-v2-story-intro">
        Over the past {yearCount} year{yearCount !== 1 ? 's' : ''}:
      </p>
      <ul className="overview-v2-story-list">
        {lines.map((line, i) => (
          <li key={`${line.metricName}-${line.type}-${i}`} className={`overview-v2-story-line overview-v2-story-${line.type}`}>
            {line.text}
          </li>
        ))}
      </ul>
    </section>
  )
}
