import { useEffect, useRef } from 'react'
import {
  Chart,
  LineElement,
  LineController,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import type { TestDataPoint } from '../../hooks/useHealthData'
import { classifyStatus, parseRefRange } from '../../utils/classify'
import { onePointPerYear } from '../../utils/dateSort'

Chart.register(LineElement, LineController, PointElement, CategoryScale, LinearScale, Tooltip, Legend)

/** Plugin: draw value label above each point of the first dataset */
function dataLabelsPlugin(chartPoints: { value: number }[], unit: string) {
  return {
    id: 'dataLabels',
    afterDatasetsDraw(chart: Chart) {
      const ctx = chart.ctx
      const meta = chart.getDatasetMeta(0)
      if (!meta?.data?.length || !chartPoints.length) return
      const fontSize = 11
      ctx.font = `${fontSize}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      meta.data.forEach((point, i) => {
        const p = chartPoints[i]
        if (!p) return
        const pt = point as { x: number; y: number }
        const label = `${p.value} ${unit}`.trim()
        ctx.fillStyle = '#8892b0'
        ctx.fillText(label, pt.x, pt.y - 8)
      })
    },
  }
}

interface Props {
  testName: string
  points: TestDataPoint[]
  onClose: () => void
}

export default function TrendDetailChart({ testName, points, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartInst = useRef<Chart | null>(null)

  useEffect(() => {
    if (!canvasRef.current) return
    chartInst.current?.destroy()

    // One point per year (latest in year) so each year shows as a distinct point on the line
    const chartPoints = onePointPerYear(points)
    const range = parseRefRange(chartPoints[0]?.ref)

    // Use year as x so axis shows 2021, 2022, 2023, 2024 clearly (year-wise)
    const xLabels = chartPoints.map(p => p.year)
    const datasets: Chart['data']['datasets'] = [
      {
        label: testName,
        data: chartPoints.map(p => ({ x: p.year as unknown as number, y: p.value })),
        borderColor: '#6c8fff',
        backgroundColor: 'rgba(108,143,255,0.1)',
        pointBackgroundColor: chartPoints.map(p => {
          const s = classifyStatus(String(p.value), p.ref, '')
          return s === 'high' ? '#f87171' : s === 'low' ? '#fbbf24' : '#34d399'
        }),
        pointRadius: 6,
        pointHoverRadius: 9,
        tension: 0.35,
        fill: false,
      } as unknown as Chart['data']['datasets'][0],
    ]

    if (range) {
      datasets.push({
        label: 'Upper limit',
        borderDash: [6, 4],
        borderColor: 'rgba(248,113,113,0.5)',
        data: chartPoints.map(p => ({ x: p.year as unknown as number, y: range[1] })),
        pointRadius: 0,
        fill: false,
      } as unknown as Chart['data']['datasets'][0])
      datasets.push({
        label: 'Lower limit',
        borderDash: [6, 4],
        borderColor: 'rgba(251,191,36,0.5)',
        data: chartPoints.map(p => ({ x: p.year as unknown as number, y: range[0] })),
        pointRadius: 0,
        fill: false,
      } as unknown as Chart['data']['datasets'][0])
    }

    chartInst.current = new Chart(canvasRef.current, {
      type: 'line',
      data: { labels: xLabels, datasets } as Chart['data'],
      options: {
        parsing: false,
        plugins: {
          legend: { labels: { color: '#8892b0', font: { size: 11 } } },
          tooltip: {
            callbacks: {
              title: (items) => {
                if (!items?.length) return ''
                const p = chartPoints[items[0].dataIndex]
                return p ? `${p.year} · ${p.date}` : ''
              },
              label: (ctx) => ` ${ctx.parsed.y} ${points[0]?.unit || ''}`,
            },
          },
        },
        scales: {
          x: {
            type: 'category',
            ticks: { color: '#8892b0', maxRotation: 0 },
            grid: { color: '#1e2235' },
          },
          y: { ticks: { color: '#8892b0' }, grid: { color: '#1e2235' } },
        },
        maintainAspectRatio: false,
      },
      plugins: [dataLabelsPlugin(chartPoints, points[0]?.unit || '')],
    })
    return () => { chartInst.current?.destroy() }
  }, [testName, points])

  const unit = points[0]?.unit ? ` (${points[0].unit})` : ''

  return (
    <div className="trend-detail-card">
      <div className="trend-detail-header">
        <h3>{testName}{unit}</h3>
        <button className="close-btn" onClick={onClose}>✕ Close</button>
      </div>
      <div className="chart-wrap tall">
        <canvas ref={canvasRef} />
      </div>
    </div>
  )
}
