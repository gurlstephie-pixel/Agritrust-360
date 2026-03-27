// Agritrust 360/src/components/logistics/VerifyForm.jsx
import { useState } from 'react'
import ChemicalsPanel from '../listings/ChemicalsPanel.jsx'
import { IconShield, IconFlag } from '../ui/Icons.jsx'

export default function VerifyForm({ listing, onApprove, onFlag }) {
  const [notes, setNotes] = useState('')
  const [grade, setGrade] = useState(listing?.quality || '')

  return (
    <div className="card card-p">
      <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:18, marginBottom:20 }}>
        Verify: {listing?.crop}
      </div>

      {/* Declared inputs */}
      <div style={{ marginBottom:20 }}>
        <ChemicalsPanel listing={listing} />
      </div>

      {/* Actual quality */}
      <div style={{ marginBottom:16 }}>
        <label className="label">Observed Quality Grade</label>
        <select className="input" value={grade} onChange={e => setGrade(e.target.value)}>
          <option value="">Select observed grade…</option>
          {['Grade A+','Grade A','Grade B','Grade C','Below Grade'].map(g => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom:20 }}>
        <label className="label">Inspector Notes</label>
        <textarea className="input" rows={3} value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="Add observations, discrepancies, or quality notes…" />
      </div>

      <div style={{ display:'flex', gap:10 }}>
        <button className="btn btn-primary" style={{ flex:1 }} onClick={() => onApprove(notes, grade)}>
          <IconShield size={16} /> Approve
        </button>
        <button className="btn btn-danger" onClick={() => onFlag(notes)}>
          <IconFlag size={16} /> Flag Issue
        </button>
      </div>
    </div>
  )
}