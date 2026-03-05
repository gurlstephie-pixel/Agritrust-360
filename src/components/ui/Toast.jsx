// Agritrust 360/src/components/ui/Toast.jsx
import { useNotification } from '../../hooks/useNotification.js'
import { IconCheck, IconX, IconInfo } from './Icons.jsx'

const TYPE_STYLES = {
  success: { background: 'var(--success)',   icon: <IconCheck size={16} color="#fff" /> },
  error:   { background: 'var(--error)',     icon: <IconX size={16} color="#fff" /> },
  info:    { background: 'var(--info)',      icon: <IconInfo size={16} color="#fff" /> },
}

export default function Toast() {
  const { toasts, dismiss } = useNotification()
  if (!toasts.length) return null

  return (
    <div style={{ position:'fixed', top:20, right:20, zIndex:9999, display:'flex', flexDirection:'column', gap:10, maxWidth:360 }}>
      {toasts.map(t => {
        const s = TYPE_STYLES[t.type] || TYPE_STYLES.success
        return (
          <div key={t.id} className="anim-slideDown"
            style={{ display:'flex', alignItems:'center', gap:10, padding:'13px 18px', borderRadius:12, background:s.background, color:'#fff', fontSize:14, fontWeight:600, boxShadow:'0 8px 24px rgba(0,0,0,0.20)', cursor:'pointer' }}
            onClick={() => dismiss(t.id)}>
            {s.icon}
            <span style={{ flex:1 }}>{t.message}</span>
            <IconX size={14} color="rgba(255,255,255,0.7)" />
          </div>
        )
      })}
    </div>
  )
}