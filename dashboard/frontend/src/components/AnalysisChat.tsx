import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface Props {
  disabled?: boolean
  placeholder?: string
  profile?: string
}

export default function AnalysisChat({ disabled, placeholder, profile = 'default' }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setError(null)
    const userMsg: ChatMessage = { role: 'user', content: text }
    setMessages(m => [...m, userMsg])
    setLoading(true)
    try {
      const history = [...messages, userMsg].map(({ role, content }) => ({ role, content }))
      const res = await fetch('/api/analysis/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, profile }),
      })
      let data: { reply?: string; error?: string }
      try {
        data = await res.json()
      } catch {
        setError(res.ok ? 'Invalid response from server' : `Server error ${res.status}`)
        setMessages(m => m.slice(0, -1))
        return
      }
      if (!res.ok) {
        setError(data.error || `Request failed (${res.status})`)
        setMessages(m => m.slice(0, -1))
        return
      }
      if (data.error) {
        setError(data.error)
        setMessages(m => m.slice(0, -1))
        return
      }
      if (data.reply == null) {
        setError('No reply from server')
        setMessages(m => m.slice(0, -1))
        return
      }
      setMessages(m => [...m, { role: 'assistant', content: data.reply! }])
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setMessages(m => m.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  const defaultPlaceholder = disabled
    ? 'Run the analysis above first, then ask follow-up questions here.'
    : 'Ask a follow-up about your analysis…'

  return (
    <div className="analysis-chat">
      <div className="analysis-chat-header">
        <span className="analysis-chat-title">Ask a follow-up</span>
        <p className="analysis-chat-desc">Get answers about your results. All processing stays on your machine.</p>
      </div>
      <div className="analysis-chat-messages" ref={listRef}>
        {messages.length === 0 && !loading && (
          <div className="analysis-chat-empty">
            <span className="analysis-chat-empty-icon">💬</span>
            <p>{placeholder ?? defaultPlaceholder}</p>
            <p className="analysis-chat-suggestions">e.g. “What should I ask my doctor about my lipids?” or “Which trend is most concerning?”</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`analysis-chat-bubble analysis-chat-bubble-${msg.role}`}>
            {msg.role === 'assistant' ? (
              <div className="analysis-chat-markdown"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
            ) : (
              <span>{msg.content}</span>
            )}
          </div>
        ))}
        {loading && (
          <div className="analysis-chat-bubble analysis-chat-bubble-assistant analysis-chat-typing">
            <span className="analysis-chat-dots">...</span>
          </div>
        )}
      </div>
      {error && (
        <div className="analysis-chat-error">
          {error}
        </div>
      )}
      <div className="analysis-chat-input-wrap">
        <textarea
          className="analysis-chat-input"
          placeholder={placeholder ?? defaultPlaceholder}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
          disabled={disabled || loading}
          rows={2}
        />
        <button
          type="button"
          className="analysis-chat-send"
          onClick={send}
          disabled={disabled || loading || !input.trim()}
          aria-label="Send message"
        >
          Send
        </button>
      </div>
    </div>
  )
}
