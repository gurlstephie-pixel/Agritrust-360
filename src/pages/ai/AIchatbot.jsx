// src/components/ai/AIchatbot.jsx
// Add <AIchatbot /> once in App.jsx just before </BrowserRouter>
import { useState, useRef, useEffect } from 'react'
import { agriChat } from '../../lib/geminiService.js'
import { useAuth } from '../../hooks/useAuth.js'

const SUGGESTIONS = {
  farmer:   ['टमाटर का सही दाम क्या है?', 'Best time to harvest this season?', 'How to improve crop grade to A+?'],
  trader:   ['Which crop has highest demand now?', 'Best bid strategy for tomatoes?', 'How does escrow work?'],
  mediator: ['How is my commission calculated?', 'Best practices for delivery?', 'How to verify quality quickly?'],
}

export default function AIchatbot() {
  const { user } = useAuth()
  const role = user?.role || 'farmer'
  const name = user?.name?.split(' ')[0] || 'there'
  const WELCOME = `Hey ${name}! 👋 I'm AgriBot, your AI assistant.\n\nAsk me anything — crop prices, bidding strategy, farming tips, or platform help. I speak Hindi and English! 🌾`

  const [open,    setOpen]    = useState(false)
  const [msgs,    setMsgs]    = useState([{ role: 'assistant', content: WELCOME }])
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const [unread,  setUnread]  = useState(0)
  const bottomRef = useRef()
  const inputRef  = useRef()

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])
  useEffect(() => { if (open) { setUnread(0); setTimeout(() => inputRef.current?.focus(), 150) } }, [open])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg || loading) return
    setInput('')
    const next = [...msgs, { role: 'user', content: msg }]
    setMsgs(next)
    setLoading(true)
    try {
      const reply = await agriChat(next, role)
      setMsgs(p => [...p, { role: 'assistant', content: reply }])
      if (!open) setUnread(u => u + 1)
    } catch (e) {
      const errMsg = e.message?.includes('API_KEY') ? 'Add VITE_GEMINI_API_KEY to your .env file.' : 'Could not connect. Check internet.'
      setMsgs(p => [...p, { role: 'assistant', content: `⚠️ ${errMsg}` }])
    } finally { setLoading(false) }
  }

  const clear = () => setMsgs([{ role: 'assistant', content: WELCOME }])
  const suggestions = SUGGESTIONS[role] || SUGGESTIONS.farmer

  return (
    <>
      {/* Floating button */}
      <div style={{ position: 'fixed', bottom: 28, right: 28, zIndex: 1100 }}>
        <button onClick={() => setOpen(p => !p)}
          style={{ width: 58, height: 58, borderRadius: '50%', border: 'none', background: 'linear-gradient(135deg,#1a4d2e,#2d7a4f)', color: '#fff', fontSize: 26, cursor: 'pointer', boxShadow: '0 6px 24px rgba(26,77,46,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', transition: 'all 0.25s' }}>
          <span style={{ transition: 'transform 0.25s', display: 'inline-block', transform: open ? 'rotate(90deg)' : 'rotate(0)' }}>
            {open ? '✕' : '🤖'}
          </span>
          {unread > 0 && !open && (
            <div style={{ position: 'absolute', top: -3, right: -3, width: 20, height: 20, borderRadius: '50%', background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>
              {unread}
            </div>
          )}
        </button>
        {!open && (
          <div style={{ position: 'absolute', bottom: 66, right: 0, background: '#1a4d2e', color: '#fff', padding: '6px 12px', borderRadius: '10px 10px 2px 10px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', pointerEvents: 'none' }}>
            Ask AgriBot 🌾
          </div>
        )}
      </div>

      {/* Chat window */}
      {open && (
        <div style={{ position: 'fixed', bottom: 98, right: 28, width: 380, height: 530, background: '#fff', borderRadius: 22, boxShadow: '0 24px 64px rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', zIndex: 1099, overflow: 'hidden', animation: 'chatSlideUp 0.28s cubic-bezier(0.34,1.56,0.64,1)' }}>
          {/* Header */}
          <div style={{ background: 'linear-gradient(135deg,#1a4d2e,#2d7a4f)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>🤖</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: 15 }}>AgriBot</div>
              <div style={{ color: 'rgba(255,255,255,0.60)', fontSize: 11 }}>{loading ? '● Thinking…' : '● Online · Hindi & English'}</div>
            </div>
            <button onClick={clear} style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(255,255,255,0.14)', border: 'none', color: 'rgba(255,255,255,0.80)', fontSize: 15, cursor: 'pointer' }}>🗑</button>
            <button onClick={() => setOpen(false)} style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(255,255,255,0.14)', border: 'none', color: 'rgba(255,255,255,0.80)', fontSize: 15, cursor: 'pointer' }}>✕</button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 8px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{ maxWidth: '82%', padding: '10px 14px', borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '4px 16px 16px 16px', background: m.role === 'user' ? 'var(--primary)' : '#f3f4f6', color: m.role === 'user' ? '#fff' : 'var(--text)', fontSize: 13, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', alignItems: 'flex-start' }}>
                <div style={{ background: '#f3f4f6', padding: '12px 16px', borderRadius: '4px 16px 16px 16px', display: 'flex', gap: 5 }}>
                  {[0, 1, 2].map(i => <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: '#9ca3af', animation: `typingDot 1.2s ease ${i * 0.2}s infinite` }} />)}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {msgs.length <= 2 && (
            <div style={{ padding: '0 12px 8px', display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => send(s)}
                  style={{ padding: '5px 11px', borderRadius: 20, border: '1.5px solid var(--border)', background: '#f9fafb', color: 'var(--text)', fontSize: 11, cursor: 'pointer', transition: 'all 0.15s', fontWeight: 500, whiteSpace: 'nowrap' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'var(--primary)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#f9fafb'; e.currentTarget.style.color = 'var(--text)'; e.currentTarget.style.borderColor = 'var(--border)' }}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding: '10px 12px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, flexShrink: 0, background: '#fff' }}>
            <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              placeholder="Type in Hindi या English…"
              style={{ flex: 1, padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 12, fontSize: 13, outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.2s', background: '#fafafa' }}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
            <button onClick={() => send()} disabled={loading || !input.trim()}
              style={{ width: 42, height: 42, borderRadius: 12, border: 'none', background: (!input.trim() || loading) ? '#e5e7eb' : 'var(--primary)', color: (!input.trim() || loading) ? '#9ca3af' : '#fff', fontSize: 18, cursor: (!input.trim() || loading) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}>➤</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes chatSlideUp { from { opacity:0; transform:translateY(24px) scale(0.96) } to { opacity:1; transform:translateY(0) scale(1) } }
        @keyframes typingDot   { 0%,80%,100% { transform:translateY(0); opacity:0.4 } 40% { transform:translateY(-5px); opacity:1 } }
      `}</style>
    </>
  )
}