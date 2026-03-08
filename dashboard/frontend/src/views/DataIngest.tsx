import { useState, useCallback, useEffect } from 'react'

const ACCEPT = '.png,.jpg,.jpeg'

interface SavedItem {
  year: string
  path: string
  filename: string
}

interface ErrorItem {
  file: string
  error: string
}

interface IngestResult {
  saved: SavedItem[]
  errors: ErrorItem[]
}

/** reports by year: { "2024": ["a.jpg", "b.png"], ... } */
type ReportsByYear = Record<string, string[]>

interface DataIngestProps {
  profile: string
}

export default function DataIngest({ profile }: DataIngestProps) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [lastResult, setLastResult] = useState<IngestResult | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  const [reports, setReports] = useState<ReportsByYear>({})
  const [reportsLoading, setReportsLoading] = useState(true)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [previewModal, setPreviewModal] = useState<{ year: string; filename: string } | null>(null)
  const [extracting, setExtracting] = useState(false)
  const [extractError, setExtractError] = useState<string | null>(null)
  const [extractResult, setExtractResult] = useState<{ years: number; pages: number; tests: number } | null>(null)

  const fetchReports = useCallback(async () => {
    setReportsError(null)
    try {
      const res = await fetch(`/api/ingest/reports?profile=${encodeURIComponent(profile)}`)
      if (!res.ok) throw new Error(res.statusText)
      const data = await res.json()
      setReports(data || {})
    } catch (err) {
      setReportsError(String(err))
      setReports({})
    } finally {
      setReportsLoading(false)
    }
  }, [profile])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const uploadFiles = useCallback(async (files: FileList | null) => {
    if (!files?.length) return
    setApiError(null)
    setLastResult(null)
    setUploading(true)
    try {
      const form = new FormData()
      form.append('profile', profile)
      for (let i = 0; i < files.length; i++) {
        form.append('files', files[i])
      }
      const res = await fetch('/api/ingest', {
        method: 'POST',
        body: form,
      })
      const data = await res.json()
      if (!res.ok) {
        setApiError(data.error || `Upload failed (${res.status})`)
        return
      }
      setLastResult({ saved: data.saved || [], errors: data.errors || [] })
      await fetchReports()
    } catch (err) {
      setApiError(String(err))
    } finally {
      setUploading(false)
    }
  }, [fetchReports, profile])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    uploadFiles(e.dataTransfer.files)
  }, [uploadFiles])

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragging(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
  }, [])

  const onFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    uploadFiles(e.target.files)
    e.target.value = ''
  }, [uploadFiles])

  const deleteReport = useCallback(async (year: string, filename: string) => {
    const key = `${year}/${filename}`
    setDeleting(key)
    try {
      const res = await fetch(
        `/api/ingest/reports/${encodeURIComponent(year)}/${encodeURIComponent(filename)}?profile=${encodeURIComponent(profile)}`,
        { method: 'DELETE' }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setApiError(data.error || `Delete failed (${res.status})`)
        return
      }
      setReports(prev => {
        const next = { ...prev }
        const list = (next[year] || []).filter(f => f !== filename)
        if (list.length) next[year] = list
        else delete next[year]
        return next
      })
    } catch (err) {
      setApiError(String(err))
    } finally {
      setDeleting(null)
    }
  }, [profile])

  const runExtract = useCallback(async () => {
    setExtractError(null)
    setExtractResult(null)
    setExtracting(true)
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setExtractError(data.error || `Extraction failed (${res.status})`)
        return
      }
      setExtractResult({ years: data.years ?? 0, pages: data.pages ?? 0, tests: data.tests ?? 0 })
      window.dispatchEvent(new CustomEvent('health-data-refresh'))
    } catch (err) {
      setExtractError(String(err))
    } finally {
      setExtracting(false)
    }
  }, [profile])

  const yearKeys = Object.keys(reports).sort()
  const totalFiles = yearKeys.reduce((n, y) => n + (reports[y]?.length ?? 0), 0)

  const closePreview = useCallback(() => setPreviewModal(null), [])
  useEffect(() => {
    if (!previewModal) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closePreview() }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [previewModal, closePreview])

  return (
    <>
      <div className="page-header">
        <h2>Add Reports</h2>
        <p>Upload report images; the year is detected from each report and files are saved to <code>reports/&lt;year&gt;/</code>. Then process them below to extract test results and refresh the dashboard.</p>
      </div>

      <div
        className={`ingest-dropzone ${dragging ? 'dragging' : ''} ${uploading ? 'uploading' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <input
          type="file"
          accept={ACCEPT}
          multiple
          onChange={onFileInputChange}
          className="ingest-file-input"
          disabled={uploading}
        />
        {uploading ? (
          <div className="ingest-dropzone-content">
            <div className="spinner" />
            <span>Detecting year from report and saving…</span>
          </div>
        ) : (
          <div className="ingest-dropzone-content">
            <span className="ingest-dropzone-icon" aria-hidden>📄</span>
            <span>Drop report images here or click to select</span>
            <span className="ingest-dropzone-accept">Year is read from each report. PNG, JPG, JPEG</span>
          </div>
        )}
      </div>

      {apiError && (
        <div className="ingest-error">{apiError}</div>
      )}

      {lastResult && (lastResult.saved.length > 0 || lastResult.errors.length > 0) && (
        <div className="ingest-result">
          {lastResult.saved.length > 0 && (
            <div className="ingest-result-saved">
              <h3>Saved ({lastResult.saved.length})</h3>
              <ul>
                {lastResult.saved.map((s, i) => (
                  <li key={i}><code>{s.path}</code> <span className="ingest-result-year">→ {s.year}</span></li>
                ))}
              </ul>
            </div>
          )}
          {lastResult.errors.length > 0 && (
            <div className="ingest-result-errors">
              <h3>Errors ({lastResult.errors.length})</h3>
              <ul>
                {lastResult.errors.map((e, i) => (
                  <li key={i}><strong>{e.file}</strong>: {e.error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <section className="ingest-extract">
        <h3 className="ingest-extract-title">Process reports</h3>
        <p className="ingest-extract-desc">Extract test results from uploaded images using the vision model. This may take a few minutes if you have many reports.</p>
        <button
          type="button"
          className="ingest-extract-btn"
          onClick={runExtract}
          disabled={extracting || totalFiles === 0}
        >
          {extracting ? (
            <>
              <span className="spinner" />
              Extracting…
            </>
          ) : (
            'Process reports & refresh dashboard'
          )}
        </button>
        {extractError && (
          <div className="ingest-error">{extractError}</div>
        )}
        {extractResult && (
          <div className="ingest-extract-result">
            Done — {extractResult.years} year(s), {extractResult.pages} page(s), {extractResult.tests} test(s) extracted. Dashboard data has been refreshed.
          </div>
        )}
      </section>

      <section className="ingest-browse">
        <h3 className="ingest-browse-title">Uploaded reports</h3>
        {reportsLoading ? (
          <div className="ingest-browse-loading">
            <div className="spinner" />
            <span>Loading…</span>
          </div>
        ) : reportsError ? (
          <div className="ingest-browse-error">{reportsError}</div>
        ) : yearKeys.length === 0 ? (
          <p className="ingest-browse-empty">No report images yet. Upload some above.</p>
        ) : (
          <div className="ingest-browse-list">
            {yearKeys.map(yr => (
              <div key={yr} className="ingest-browse-year">
                <h4 className="ingest-browse-year-title">reports/{yr}/</h4>
                <ul className="ingest-browse-files">
                  {(reports[yr] || []).map(fn => {
                    const key = `${yr}/${fn}`
                    const isDeleting = deleting === key
                    const previewUrl = `/api/ingest/reports/file/${encodeURIComponent(yr)}/${encodeURIComponent(fn)}?profile=${encodeURIComponent(profile)}`
                    return (
                      <li key={key} className="ingest-browse-file">
                        <div
                          className="ingest-browse-file-preview"
                          role="button"
                          tabIndex={0}
                          onClick={() => setPreviewModal({ year: yr, filename: fn })}
                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPreviewModal({ year: yr, filename: fn }) } }}
                          title="Click to view full size"
                        >
                          <img src={previewUrl} alt="" loading="lazy" />
                        </div>
                        <div className="ingest-browse-file-info">
                          <span className="ingest-browse-file-name">{fn}</span>
                          <button
                            type="button"
                            className="ingest-browse-file-delete"
                            onClick={(e) => { e.stopPropagation(); deleteReport(yr, fn) }}
                            disabled={isDeleting}
                            title="Delete this report image"
                          >
                            {isDeleting ? 'Deleting…' : 'Delete'}
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
        {!reportsLoading && totalFiles > 0 && (
          <p className="ingest-browse-count">{totalFiles} file{totalFiles !== 1 ? 's' : ''} across {yearKeys.length} year{yearKeys.length !== 1 ? 's' : ''}</p>
        )}
      </section>

      {previewModal && (
        <div
          className="ingest-preview-modal-backdrop"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
          aria-label="Report image preview"
        >
          <div className="ingest-preview-modal-content" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="ingest-preview-modal-close"
              onClick={closePreview}
              aria-label="Close preview"
            >
              ×
            </button>
            <img
              src={`/api/ingest/reports/file/${encodeURIComponent(previewModal.year)}/${encodeURIComponent(previewModal.filename)}?profile=${encodeURIComponent(profile)}`}
              alt={`Report ${previewModal.filename}`}
              className="ingest-preview-modal-img"
            />
            <p className="ingest-preview-modal-caption">reports/{profile}/{previewModal.year}/{previewModal.filename}</p>
          </div>
        </div>
      )}
    </>
  )
}
