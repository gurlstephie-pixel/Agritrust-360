// Agritrust 360/src/components/listings/ListingFilters.jsx
import { IconSearch } from '../ui/Icons.jsx'

const STATUS_FILTERS = [
  { value:'all',      label:'All'      },
  { value:'active',   label:'🟢 Open'  },
  { value:'bidding',  label:'🔴 Live'  },
  { value:'upcoming', label:'🔵 Soon'  },
]

export default function ListingFilters({ search, onSearch, status, onStatus }) {
  return (
    <div style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:24 }}>
      {/* Search */}
      <div style={{ position:'relative', flex:1, minWidth:200 }}>
        <div style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--muted)', pointerEvents:'none' }}>
          <IconSearch size={16} />
        </div>
        <input className="input" style={{ paddingLeft:40 }}
          value={search} onChange={e => onSearch(e.target.value)}
          placeholder="Search crop name, location…" />
      </div>

      {/* Status pills */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        {STATUS_FILTERS.map(f => (
          <button key={f.value}
            className={`btn btn-sm ${status === f.value ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => onStatus(f.value)}>
            {f.label}
          </button>
        ))}
      </div>
    </div>
  )
}