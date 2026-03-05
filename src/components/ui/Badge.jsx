// Agritrust 360/src/components/ui/Badge.jsx

/**
 * variant: 'green' | 'amber' | 'red' | 'blue' | 'purple'
 */
export default function Badge({ children, variant = 'green', style = {} }) {
  return (
    <span className={`badge badge-${variant}`} style={style}>
      {children}
    </span>
  )
}