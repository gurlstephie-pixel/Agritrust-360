// src/pages/mediator/AssignedTasks.jsx
import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { supabase } from '../../lib/supabase.js';
import { useNotification } from '../../hooks/useNotification.js';
import TaskCard from '../../components/mediator/TaskCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatINR, computePayouts } from '../../lib/utils.js';

export default function AssignedTasks() {
  const { user, isDemoUser, userTransactions } = useAuth();
  const { notify } = useNotification();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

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

    setLoading(true);

    const fetchAssignedTasks = async () => {
      try {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .eq('mediator_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching mediator tasks:', error);
          notify('Failed to load assigned tasks', 'error');
          setTransactions([]);
        } else {
          setTransactions(data || []);
        }
      } catch (err) {
        console.error('Unexpected error:', err);
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAssignedTasks();

    // Optional: real-time updates (uncomment if needed)
    // const channel = supabase
    //   .channel('mediator-tasks')
    //   .on(
    //     'postgres_changes',
    //     { event: '*', schema: 'public', table: 'transactions', filter: `mediator_id=eq.${user.id}` },
    //     () => fetchAssignedTasks()
    //   )
    //   .subscribe();

    // return () => supabase.removeChannel(channel);
  }, [user?.id, isDemoUser, userTransactions, notify]);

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

  if (loading) {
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
          description="Pickup and delivery tasks will appear here once you are assigned as a mediator for an order."
        />
      ) : (
        transactions.map((t) => {
          const amount = t.amount || t.total_amount || 0;
          const { mediator: commission } = computePayouts(amount);

          // Pass enriched transaction to TaskCard
          const enriched = {
            ...t,
            commission,
            formattedAmount: formatINR(amount),
            commissionFormatted: formatINR(commission),
            farmerName: t.farmerName || t.farmer_name || '—',
            traderName: t.traderName || t.trader_name || '—',
            crop: t.crop || t.listing_crop || 'Produce',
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