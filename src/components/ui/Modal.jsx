// Agritrust 360/src/components/ui/Modal.jsx
import { useEffect } from 'react'
import { IconX } from './Icons.jsx'

export default function Modal({ open, onClose, title, children, maxWidth = 700, footer }) {
  // Close on Escape key
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-overlay anim-fadeIn" onClick={onClose}>
      <div
        className="modal-box anim-slideUp"
        style={{ maxWidth }}
        onClick={e => e.stopPropagation()}
      >
        {title && (
          <div className="modal-header">
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 18 }}>{title}</h3>
            <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
              <IconX size={18} />
            </button>
          </div>
        )}

        <div className="modal-body">
          {children}
        </div>

        {footer && (
          <div className="modal-footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}