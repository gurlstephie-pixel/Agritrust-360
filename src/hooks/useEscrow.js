import { useCallback, useEffect, useState } from 'react'
import {
  completeEscrowDistribution,
  createEscrowAndDeductUpfront,
  fetchEscrowsByRole,
  markEscrowDisputed,
  refundEscrow,
  subscribeToEscrows,
} from '../services/escrowService.js'

export function useEscrow({ userId, role }) {
  const [escrows, setEscrows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const refreshEscrows = useCallback(async () => {
    if (!userId || !role) {
      setEscrows([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data, error: fetchError } = await fetchEscrowsByRole({ userId, role })
      if (fetchError) throw fetchError
      setEscrows(data || [])
    } catch (err) {
      setError(err.message || 'Unable to load escrows.')
    } finally {
      setLoading(false)
    }
  }, [userId, role])

  useEffect(() => {
    refreshEscrows()
  }, [refreshEscrows])

  useEffect(() => {
    if (!userId || !role) return () => {}
    return subscribeToEscrows({ role, userId, onChange: refreshEscrows })
  }, [role, userId, refreshEscrows])

  const createFromAcceptedBid = useCallback(async bidId => {
    setActionLoading(true)
    setError('')
    try {
      const { data, error: rpcError } = await createEscrowAndDeductUpfront(bidId)
      if (rpcError) throw rpcError
      await refreshEscrows()
      return { data, error: null }
    } catch (err) {
      const message = err.message || 'Escrow creation failed.'
      setError(message)
      return { data: null, error: message }
    } finally {
      setActionLoading(false)
    }
  }, [refreshEscrows])

  const completeEscrow = useCallback(async (escrowId, resolution = 'release_funds') => {
    setActionLoading(true)
    setError('')
    try {
      const { data, error: rpcError } = await completeEscrowDistribution(escrowId, resolution)
      if (rpcError) throw rpcError
      await refreshEscrows()
      return { data, error: null }
    } catch (err) {
      const message = err.message || 'Escrow completion failed.'
      setError(message)
      return { data: null, error: message }
    } finally {
      setActionLoading(false)
    }
  }, [refreshEscrows])

  const disputeEscrow = useCallback(async (escrowId, reason) => {
    setActionLoading(true)
    setError('')
    try {
      const { data, error: updateError } = await markEscrowDisputed(escrowId, reason)
      if (updateError) throw updateError
      await refreshEscrows()
      return { data, error: null }
    } catch (err) {
      const message = err.message || 'Dispute update failed.'
      setError(message)
      return { data: null, error: message }
    } finally {
      setActionLoading(false)
    }
  }, [refreshEscrows])

  const refundDisputedEscrow = useCallback(async (escrowId, reason) => {
    setActionLoading(true)
    setError('')
    try {
      const { data, error: rpcError } = await refundEscrow(escrowId, reason)
      if (rpcError) throw rpcError
      await refreshEscrows()
      return { data, error: null }
    } catch (err) {
      const message = err.message || 'Refund failed.'
      setError(message)
      return { data: null, error: message }
    } finally {
      setActionLoading(false)
    }
  }, [refreshEscrows])

  return {
    escrows,
    loading,
    error,
    actionLoading,
    refreshEscrows,
    createFromAcceptedBid,
    completeEscrow,
    disputeEscrow,
    refundDisputedEscrow,
  }
}
