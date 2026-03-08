import { useState, useCallback } from 'react'

const ACCEPT = '.png,.jpg,.jpeg'
const CURRENT_YEAR = new Date().getFullYear()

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

export default function DataIngest() {
  const [year, setYear] = useState(String(CURRENT_YEAR))
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [lastResult, setLastResult] = useState<IngestResult | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  const uploadFiles = useCallback(async (files: FileList | null) => {
    if (!files?.length) return
    setApiError(null)
    setLastResult(null)
    setUploading(true)
    try {
      const form = new FormData()
      form.set('year', year)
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
    } catch (err) {
      setApiError(String(err))
    } finally {
      setUploading(false)
    }
  }, [year])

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

  const yearNum = parseInt(year, 10)
  const yearValid = year.length === 4 && !isNaN(yearNum) && yearNum >= 1990 && yearNum <= 2100

  return (
    <>
      <div className="page-header">
        <h2>Add Reports</h2>
        <p>Drop or select report images to add them to <code>reports/&lt;year&gt;/</code>. Run the extraction pipeline afterward to update your dashboard.</p>
      </div>

      <div className="ingest-controls">
        <label className="ingest-year-label">
          Year folder
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className={`ingest-year-input ${yearValid ? '' : 'invalid'}`}
            placeholder="e.g. 2024"
          />
        </label>
        <p className="ingest-year-hint">Images will be saved under reports/{year || '…'}/</p>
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
          disabled={uploading || !yearValid}
        />
        {uploading ? (
          <div className="ingest-dropzone-content">
            <div className="spinner" />
            <span>Uploading…</span>
          </div>
        ) : (
          <div className="ingest-dropzone-content">
            <span className="ingest-dropzone-icon" aria-hidden>📄</span>
            <span>Drop images here or click to select</span>
            <span className="ingest-dropzone-accept">PNG, JPG, JPEG</span>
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
                  <li key={i}><code>{s.path}</code></li>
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

      <p className="ingest-footer">
        Files are stored under <code>reports/&lt;year&gt;/</code>. Run <code>python3 main.py</code> (or your extraction pipeline) to process new images and refresh the dashboard.
      </p>
    </>
  )
}
