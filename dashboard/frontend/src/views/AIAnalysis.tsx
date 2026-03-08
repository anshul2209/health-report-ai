import { useState, useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import AnalysisChat from '../components/AnalysisChat'
import { parseReportSections, REPORT_SECTION_LABELS, REPORT_SECTION_ICONS } from '../utils/parseReportSections'

type TabId = 'report' | 'chat'

interface ReportState {
  result: string
  cached: boolean
  generatedAt?: number
}

function formatGeneratedAt(ts?: number): string {
  if (ts == null) return ''
  const sec = Math.floor(Date.now() / 1000 - ts)
  if (sec < 60) return 'Just now'
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} hr ago`
  const d = Math.floor(hr / 24)
  return `${d} day${d > 1 ? 's' : ''} ago`
}

const SECTION_ORDER: Array<keyof typeof REPORT_SECTION_LABELS> = [
  'yearly_summary',
  'improvements',
  'concerns',
  'lifestyle',
]

export default function AIAnalysis({ profile }: { profile: string }) {
  const [activeTab, setActiveTab] = useState<TabId>('report')
  const [reportState, setReportState] = useState<ReportState | null>(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)

  const sections = useMemo(() => {
    if (!reportState?.result) return null
    return parseReportSections(reportState.result)
  }, [reportState?.result])

  const hasReport = !!reportState?.result
  const chatDisabled = !hasReport

  async function runReport(forceRefresh: boolean) {
    setReportError(null)
    setReportLoading(true)
    try {
      const url = forceRefresh
        ? `/api/analysis/refresh/report?profile=${encodeURIComponent(profile)}`
        : `/api/analysis/report?profile=${encodeURIComponent(profile)}`
      const method = forceRefresh ? 'POST' : 'GET'
      const res = await fetch(url, { method })
      const data = await res.json()
      if (data.error) {
        setReportError(data.error)
        if (!reportState?.result) setReportState({ result: `**Error:** ${data.error}`, cached: false })
      } else {
        setReportState({
          result: data.result,
          cached: data.cached ?? false,
          generatedAt: data.generated_at ?? undefined,
        })
      }
    } catch (err) {
      setReportError(String(err))
      if (!reportState?.result) setReportState({ result: `**Request failed:** ${String(err)}`, cached: false })
    } finally {
      setReportLoading(false)
    }
  }

  return (
    <>
      <div className="page-header analysis-page-header">
        <h2>AI Analysis</h2>
        <p>Yearly health summary, improvements, concerns, and lifestyle focus — plus follow-up questions in Chat. Runs locally; your data stays on your machine.</p>
      </div>

      <div className="analysis-tabs" role="tablist" aria-label="Report or Chat">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'report'}
          aria-controls="panel-report"
          id="tab-report"
          className={`analysis-tab ${activeTab === 'report' ? 'active' : ''}`}
          onClick={() => setActiveTab('report')}
        >
          Report
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'chat'}
          aria-controls="panel-chat"
          id="tab-chat"
          className={`analysis-tab ${activeTab === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          Chat
        </button>
      </div>

      {activeTab === 'report' && (
        <div id="panel-report" role="tabpanel" aria-labelledby="tab-report" className="analysis-report-panel">
          {!hasReport && !reportLoading && (
            <div className="analysis-report-cta">
              <p>Generate a single report with yearly summary, improvements, concerns, and suggested lifestyle focus.</p>
              <button
                type="button"
                className="analysis-report-run-btn"
                onClick={() => runReport(false)}
                disabled={reportLoading}
              >
                Generate report
              </button>
            </div>
          )}

          {reportLoading && (
            <div className="analysis-report-loading">
              <div className="spinner" />
              <span>Generating report… this may take 30–90 seconds</span>
            </div>
          )}

          {hasReport && !reportLoading && sections && Object.keys(sections).length > 0 && (
            <>
              <div className="analysis-report-meta">
                {reportState?.cached && reportState?.generatedAt && (
                  <span className="analysis-report-badge">Generated {formatGeneratedAt(reportState.generatedAt)}</span>
                )}
                <button
                  type="button"
                  className="analysis-report-refresh"
                  onClick={() => runReport(true)}
                  disabled={reportLoading}
                >
                  Re-run report
                </button>
              </div>
              <div className="analysis-report-sections">
                {SECTION_ORDER.map(key => {
                  const content = sections[key]
                  if (!content) return null
                  return (
                    <section key={key} className="analysis-report-card">
                      <h3 className="analysis-report-card-title">
                        <span className="analysis-report-card-icon" aria-hidden>{REPORT_SECTION_ICONS[key]}</span>
                        {REPORT_SECTION_LABELS[key]}
                      </h3>
                      <div className="analysis-report-card-content">
                        <ReactMarkdown>{content}</ReactMarkdown>
                      </div>
                    </section>
                  )
                })}
              </div>
            </>
          )}

          {hasReport && !reportLoading && (!sections || Object.keys(sections).length === 0) && (
            <div className="analysis-report-fallback">
              <div className="analysis-report-card">
                <div className="analysis-report-card-content">
                  <ReactMarkdown>{reportState?.result}</ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {reportError && !reportState?.result && (
            <div className="analysis-report-error">{reportError}</div>
          )}
        </div>
      )}

      {activeTab === 'chat' && (
        <div id="panel-chat" role="tabpanel" aria-labelledby="tab-chat" className="analysis-chat-panel">
          <AnalysisChat
            disabled={chatDisabled}
            placeholder={chatDisabled ? 'Generate a report first, then ask follow-up questions here.' : 'Ask a follow-up about your report…'}
            profile={profile}
          />
        </div>
      )}

      <div className="analysis-privacy-note">
        <strong>Privacy:</strong> Analysis runs on your machine using Ollama. No data is sent to external servers. Results are cached until you re-run or add new data.
      </div>
    </>
  )
}
