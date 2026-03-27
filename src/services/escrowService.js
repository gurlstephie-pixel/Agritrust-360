// src/lib/escrowService.js
// ================================================================
// Pure Supabase Escrow — no payment gateway required.
//
// FLOW:
//   1. Trader clicks "Confirm & Hold in Escrow"
//      → escrow_status = 'payment_held'  (funds "locked" in DB)
//   2. logistics reviews → clicks Approve
//      → escrow_status = 'released'  (farmer gets 90%)
//   OR logistics clicks Reject
//      → escrow_status = 'refunded'  (trader gets back)
//
// Every state change is logged to escrow_events for audit trail.
// ================================================================

import { supabase } from '../lib/supabase.js'
// Commission splits — must sum to 100
export const COMMISSION = {
  farmer: 90,
  logistics: 5,
  platform: 5,
}

async function enrichPartyNames(rows) {
  const list = Array.isArray(rows) ? rows : []
  const ids = Array.from(new Set(
    list
      .flatMap(r => [r?.farmer_id, r?.trader_id])
      .filter(Boolean)
  ))

  if (ids.length === 0) return list

  // Best-effort: if profiles SELECT is blocked by RLS, we return rows as-is.
  const { data: profs, error } = await supabase
    .from('profiles')
    .select('id,name')
    .in('id', ids)

  if (error || !Array.isArray(profs)) return list

  const nameById = {}
  for (const p of profs) nameById[p.id] = p.name

  return list.map(r => ({
    ...r,
    farmer_name: r.farmer_name || r.listings?.farmer_name || nameById[r.farmer_id] || null,
    trader_name: r.trader_name || nameById[r.trader_id] || null,
  }))
}

function isMissingColumnError(error) {
  const msg = String(error?.message || '').toLowerCase()
  return error?.code === '42703' || error?.code === 'PGRST204' || msg.includes('does not exist') || msg.includes('schema cache')
}

function getMissingColumnName(error) {
  const text = String(error?.message || '')
  const schemaCacheMatch = text.match(/'([a-zA-Z0-9_]+)'\s+column/i)
  if (schemaCacheMatch?.[1]) return schemaCacheMatch[1]

  const pgMatch = text.match(/column\s+["']?(?:transactions\.)?([a-zA-Z0-9_]+)["']?\s+does not exist/i)
  return pgMatch?.[1] || null
}

async function runTransactionUpdateWithColumnFallback({ transactionId, updatePayload, filterBuilder }) {
  let payload = { ...updatePayload }
  let attempts = 0
  let lastError = null

  while (attempts < 12) {
    let query = supabase.from('transactions').update(payload).eq('id', transactionId)
    query = filterBuilder ? filterBuilder(query) : query

    const { error } = await query
    if (!error) return { error: null }

    lastError = error
    if (!isMissingColumnError(error)) break

    const missing = getMissingColumnName(error)
    if (!missing || !(missing in payload)) break

    delete payload[missing]
    attempts += 1
  }

  return { error: lastError }
}

// ── Calculate splits (paise-accurate, no float drift)
export function calcSplits(totalINR) {
  const total = Number(totalINR) || 0
  if (total <= 0) {
    return {
      farmerShare: 0,
      logisticsShare: 0,
      platformShare: 0,
      farmerPct: 90,
      logisticsPct: 5,
      platformPct: 5,
    }
  }
  const paise    = Math.round(total * 100)
  const farmer   = Math.floor(paise * COMMISSION.farmer   / 100)
  const logistics = Math.floor(paise * COMMISSION.logistics / 100)
  const platform = paise - farmer - logistics
  return {
    farmerShare:   farmer   / 100,
    logisticsShare: logistics / 100,
    platformShare: platform / 100,
    farmerPct:     COMMISSION.farmer,
    logisticsPct:   COMMISSION.logistics,
    platformPct:   COMMISSION.platform,
  }
}

// ── Generate a payment reference ID
function generateRef() {
  const ts   = Date.now().toString(36).toUpperCase()
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase()
  return `ESC-${ts}-${rand}`
}

// ── Log an event to escrow_events audit table
async function logEvent({ transactionId, eventType, actorId, actorRole, metadata = {} }) {
  if (!transactionId || transactionId.startsWith('txn-') || transactionId.startsWith('esc-')) return
  await supabase.from('escrow_events').insert({
    transaction_id: transactionId,
    event_type:     eventType,
    actor_id:       actorId,
    actor_role:     actorRole,
    metadata,
  }).then(() => {})   // fire and forget
}

// ================================================================
// STEP 1 — Trader confirms payment → funds locked in escrow
// ================================================================
export async function holdInEscrow({ transaction, traderUser }) {
  const uid    = traderUser?.supabaseId || traderUser?.id
  const total  = Number(transaction.amount || transaction.total_amount || 0)
  const splits = calcSplits(total)
  const ref    = generateRef()

  // Demo mode — just return success without hitting DB
  if (!uid || String(transaction.id).startsWith('txn-') || String(transaction.id).startsWith('esc-')) {
    return { success: true, ref, splits, demo: true }
  }

  const updatePayload = {
    escrow_status:    'payment_held',
    status:           'pending',
    payment_method:   'supabase_escrow',
    payment_ref:      ref,
    payment_held_at:  new Date().toISOString(),
    farmer_share:     splits.farmerShare,
    logistics_share:  splits.logisticsShare,
    platform_share:   splits.platformShare,
    farmer_pct:       COMMISSION.farmer,
    logistics_pct:    COMMISSION.logistics,
    platform_pct:     COMMISSION.platform,
  }

  const { error } = await runTransactionUpdateWithColumnFallback({
    transactionId: transaction.id,
    updatePayload,
    filterBuilder: (query) => query.eq('trader_id', uid), // security: trader can only update their own
  })

  if (error) throw new Error(error.message)

  await logEvent({
    transactionId: transaction.id,
    eventType:     'payment_held',
    actorId:       uid,
    actorRole:     'trader',
    metadata:      { ref, amount: total, splits },
  })

  return { success: true, ref, splits }
}

// ================================================================
// STEP 2A — logistics approves → funds released to farmer
// ================================================================
export async function releaseFunds({ transaction, logisticsId }) {
  const actorId = logisticsId
  const total  = Number(transaction.amount || transaction.total_amount || 0)
  const splits = calcSplits(total)

  // Demo mode
  if (!actorId || String(transaction.id).startsWith('txn-') || String(transaction.id).startsWith('esc-')) {
    return { success: true, splits, demo: true }
  }

  const updatePayload = {
    escrow_status:   'released',
    status:          'completed',
    logistics_id:    actorId,
    approved_by:     actorId,
    approved_at:     new Date().toISOString(),
    farmer_share:    splits.farmerShare,
    logistics_share: splits.logisticsShare,
    platform_share:  splits.platformShare,
  }

  const { error } = await runTransactionUpdateWithColumnFallback({
    transactionId: transaction.id,
    updatePayload,
    filterBuilder: (query) => query.or(`logistics_id.eq.${actorId},logistics_id.is.null`), // assigned logistics or first claimer
  })

  if (error) throw new Error(error.message)

  await logEvent({
    transactionId: transaction.id,
    eventType:     'funds_released',
    actorId:       actorId,
    actorRole:     'logistics',
    metadata:      { splits, amount: total },
  })

  return { success: true, splits }
}

// ================================================================
// STEP 2B — logistics rejects → refund to trader
// ================================================================
export async function rejectAndRefund({ transaction, logisticsId, reason }) {
  const actorId = logisticsId
  // Demo mode
  if (!actorId || String(transaction.id).startsWith('txn-') || String(transaction.id).startsWith('esc-')) {
    return { success: true, demo: true }
  }

  const updatePayload = {
    escrow_status:    'refunded',
    status:           'cancelled',
    logistics_id:     actorId,
    rejected_by:      actorId,
    rejected_at:      new Date().toISOString(),
    rejection_reason: reason || 'Rejected by logistics',
  }

  const { error } = await runTransactionUpdateWithColumnFallback({
    transactionId: transaction.id,
    updatePayload,
    filterBuilder: (query) => query.or(`logistics_id.eq.${actorId},logistics_id.is.null`),
  })

  if (error) throw new Error(error.message)

  await logEvent({
    transactionId: transaction.id,
    eventType:     'payment_refunded',
    actorId:       actorId,
    actorRole:     'logistics',
    metadata:      { reason },
  })

  return { success: true }
}

// ================================================================
// HELPERS — fetch transactions by role
// ================================================================
export async function fetchTraderOrders(traderId) {
  const { data, error } = await supabase
    .from('transactions')
    .select('*, listings (id, farmer_name)')
    .eq('trader_id', traderId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
}

export async function fetchFarmerPayments(farmerId) {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('farmer_id', farmerId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
}

export async function fetchlogisticsEscrow(logisticsId) {
  const assigned = await supabase
    .from('transactions')
    .select('*, listings(id,crop,location,farmer_name)')
    .eq('logistics_id', logisticsId)
    .order('created_at', { ascending: false })

  if (assigned.error) throw new Error(assigned.error.message)

  const unassignedHeld = await supabase
    .from('transactions')
    .select('*, listings(id,crop,location,farmer_name)')
    .is('logistics_id', null)
    .eq('escrow_status', 'payment_held')
    .order('created_at', { ascending: false })

  if (unassignedHeld.error && !isMissingColumnError(unassignedHeld.error)) {
    throw new Error(unassignedHeld.error.message)
  }

  const rows = [...(assigned.data || [])]
  for (const row of unassignedHeld.data || []) {
    if (!rows.some(item => item.id === row.id)) rows.push(row)
  }

  rows.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  return await enrichPartyNames(rows)
}
