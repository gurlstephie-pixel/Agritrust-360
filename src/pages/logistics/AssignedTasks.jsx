// src/pages/logistics/AssignedTasks.jsx
import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { supabase } from '../../lib/supabase.js';
import { useNotification } from '../../hooks/useNotification.js';
import TaskCard from '../../components/logistics/TaskCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatINR, computePayouts } from '../../lib/utils.js';

function fmtDateShort(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function buildTimeline(t) {
  const escrow = String(t.escrow_status || '').toLowerCase()
  const status = String(t.status || '').toLowerCase()
  const created = fmtDateShort(t.created_at)

  const held = escrow === 'payment_held' || escrow === 'released' || escrow === 'refunded'
  const assigned = status === 'logistics_assigned' || status === 'in_transit' || status === 'delivered' || status === 'settled' || status === 'completed'
  const transit = status === 'in_transit' || status === 'delivered' || status === 'settled' || status === 'completed'
  const delivered = status === 'delivered' || status === 'settled' || status === 'completed'
  const closed = escrow === 'released' || escrow === 'refunded' || status === 'settled' || status === 'completed'

  return [
    { event: 'Order Created', date: created, done: true },
    { event: 'Escrow Held', date: held ? created : '—', done: held },
    { event: 'Logistics Assigned', date: assigned ? created : '—', done: assigned },
    { event: 'In Transit', date: transit ? created : '—', done: transit },
    { event: 'Delivered', date: delivered ? created : '—', done: delivered },
    { event: escrow === 'refunded' ? 'Refunded' : 'Released', date: closed ? created : '—', done: closed },
  ]
}

export default function AssignedTasks() {
  const { user, isDemoUser, userTransactions } = useAuth();
  const { notify } = useNotification();
  const [transactions, setTransactions] = useState([]);
  const [nameById, setNameById] = useState({});
  const [loading, setLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);

  useEffect(() => {
    if (isDemoUser) {
      setTransactions(userTransactions || []);
      setLoading(false);
      return;
    }

    if (!user?.id || !supabase) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    if (!initialLoaded) setLoading(true);

    let cancelled = false;
    const fetchAssignedTasks = async () => {
      try {
        const uid = user?.supabaseId || user?.id;
        const { data, error } = await supabase
          .from('transactions')
          .select(`
            *,
            listings ( id, crop, location, farmer_name )
          `)
          .or(`logistics_id.eq.${uid},and(logistics_id.is.null,escrow_status.eq.payment_held)`)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching logistics tasks:', error);
          const msg = String(error?.message || '').toLowerCase()
          if (error?.status === 403 || msg.includes('row level security') || msg.includes('permission denied')) {
            notify('RLS blocked loading tasks. Add a SELECT policy for logistics on transactions.', 'error');
          } else {
            notify('Failed to load assigned tasks', 'error');
          }
          if (!cancelled) setTransactions([]);
        } else {
          const rows = data || []
          if (!cancelled) setTransactions(rows);

          // Best-effort name lookup if trader_name/farmer_name isn't stored on transactions.
          // This requires profiles SELECT to be allowed by RLS; if not, we just keep fallbacks.
          const ids = Array.from(new Set(
            rows
              .flatMap(r => [r.farmer_id, r.trader_id])
              .filter(Boolean)
          ))

          const missing = ids.filter(id => !nameById[id])
          if (missing.length > 0) {
            const { data: profs, error: pErr } = await supabase
              .from('profiles')
              .select('id,name')
              .in('id', missing)

            if (!pErr && Array.isArray(profs)) {
              const next = { ...nameById }
              for (const p of profs) next[p.id] = p.name
              if (!cancelled) setNameById(next)
            }
          }
        }
      } catch (err) {
        console.error('Unexpected error:', err);
        if (!cancelled) setTransactions([]);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setInitialLoaded(true);
        }
      }
    };

    fetchAssignedTasks();
    const timer = setInterval(fetchAssignedTasks, 10000);
    window.addEventListener('focus', fetchAssignedTasks);

    // Optional: real-time updates (uncomment if needed)
    // const channel = supabase
    //   .channel('logistics-tasks')
    //   .on(
    //     'postgres_changes',
    //     { event: '*', schema: 'public', table: 'transactions', filter: `logistics_id=eq.${user.id}` },
    //     () => fetchAssignedTasks()
    //   )
    //   .subscribe();

    // return () => supabase.removeChannel(channel);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', fetchAssignedTasks);
    };
  }, [user?.id, user?.supabaseId, isDemoUser, userTransactions, notify]);

  const handleConfirmDelivery = (id) => {
    // In real app → this should call supabase update + then refresh
    // For now we simulate locally (demo + optimistic UI)
    setTransactions(prev =>
      prev.map(t =>
        t.id === id ? { ...t, status: 'delivered' } : t
      )
    );
    notify('Delivery confirmed! Settlement will be processed soon.', 'success');
  };

  const handleContactFarmer = (t) => {
    notify(`Farmer ${t.farmerName || t.farmer_name || '—'} has been notified of your arrival.`, 'info');
    // In real app: send notification / create message / call Twilio/WhatsApp API etc.
  };

  if (loading && !initialLoaded) {
    return (
      <div className="anim-fadeIn" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'var(--muted)', fontSize: 16 }}>Loading your assigned tasks...</div>
      </div>
    );
  }

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">Assigned Tasks</div>
          <div className="section-sub">
            {transactions.length} task{transactions.length !== 1 ? 's' : ''} assigned
          </div>
        </div>
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No tasks assigned yet"
          description="Pickup and delivery tasks will appear here once you are assigned as a logistics for an order."
        />
      ) : (
        transactions.map((t) => {
          const amount = Number(t.amount || t.total_amount || 0);
          const { logistics: commission } = computePayouts(amount);

          // Pass enriched transaction to TaskCard
          const enriched = {
            ...t,
            status: t.status || (t.escrow_status === 'payment_held' ? 'logistics_assigned' : 'pending'),
            amount,
            commission,
            formattedAmount: formatINR(amount),
            commissionFormatted: formatINR(commission),
            farmerName:
              t.farmerName ||
              t.farmer_name ||
              t.listings?.farmer_name ||
              nameById[t.farmer_id] ||
              '—',
            traderName:
              t.traderName ||
              t.trader_name ||
              nameById[t.trader_id] ||
              '—',
            crop: t.crop || t.listings?.crop || t.listing_crop || 'Produce',
            timeline: buildTimeline(t),
          };

          return (
            <TaskCard
              key={t.id}
              transaction={enriched}
              onConfirmDelivery={() => handleConfirmDelivery(t.id)}
              onContact={() => handleContactFarmer(t)}
            />
          );
        })
      )}
    </div>
  );
}
