// Agritrust 360/src/hooks/useTransactions.js
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext.jsx'

export function useTransactions() {
  const { transactions, setTransactions } = useContext(AuthContext)

  function updateTransaction(id, patch) {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t))
  }

  function addTransaction(txn) {
    setTransactions(prev => [txn, ...prev])
  }

  function advanceTimeline(id, stepIndex) {
    setTransactions(prev => prev.map(t => {
      if (t.id !== id) return t
      const timeline = t.timeline.map((step, i) =>
        i <= stepIndex ? { ...step, done: true } : step
      )
      return { ...t, timeline }
    }))
  }

  return { transactions, updateTransaction, addTransaction, advanceTimeline }
}