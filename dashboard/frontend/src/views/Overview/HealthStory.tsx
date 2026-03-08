import type { TestDataPoint } from '../../hooks/useHealthData'
import { buildHealthStoryLines } from './healthStoryLines'

interface Props {
  trendableData: Record<string, TestDataPoint[]>
  metricNames: string[]
  yearCount: number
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
