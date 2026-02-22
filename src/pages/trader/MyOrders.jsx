// src/pages/trader/MyOrders.jsx
import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { supabase } from '../../lib/supabase.js';
import Timeline from '../../components/mediator/Timeline.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatINR, computePayouts, txnStatusLabel, txnStatusBadge } from '../../lib/utils.js';

export default function MyOrders() {
  const { user, isDemoUser, userTransactions } = useAuth();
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

    const fetchTransactions = async () => {
      try {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .eq('trader_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching transactions:', error);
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

    fetchTransactions();

    // Optional: real-time subscription (uncomment if desired)
    // const channel = supabase
    //   .channel('trader-transactions')
    //   .on(
    //     'postgres_changes',
    //     { event: '*', schema: 'public', table: 'transactions', filter: `trader_id=eq.${user.id}` },
    //     (payload) => {
    //       // simplistic refresh — in real app you’d merge/update more smartly
    //       fetchTransactions();
    //     }
    //   )
    //   .subscribe();

    // return () => { supabase.removeChannel(channel); };
  }, [user?.id, isDemoUser, userTransactions]);

  if (loading) {
    return (
      <div className="anim-fadeIn" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'var(--muted)', fontSize: 16 }}>Loading your orders...</div>
      </div>
    );
  }

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">My Orders</div>
          <div className="section-sub">
            {transactions.length} order{transactions.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          icon="📦"
          title="No orders yet"
          description="Win a bid to create your first order. Browse available crops and place your bids."
        />
      ) : (
        transactions.map((t) => {
          const { deposit } = computePayouts(t.amount);
          const paidDeposit = t.deposit || deposit;

          return (
            <div key={t.id} className="card card-p anim-slideUp" style={{ marginBottom: 24 }}>
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 20,
                }}
              >
                <div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 20 }}>
                    {t.crop || t.listing_crop || 'Produce'}
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                    Farmer: <strong>{t.farmerName || t.farmer_name || '—'}</strong>
                    {(t.mediatorName || t.mediator_name) && (
                      <>
                        {' · '}Mediator: <strong>{t.mediatorName || t.mediator_name}</strong>
                      </>
                    )}
                  </div>
                </div>
                <span className={`badge ${txnStatusBadge(t.status)}`}>
                  {txnStatusLabel(t.status)}
                </span>
              </div>

              {/* Financials */}
              <div className="grid-3" style={{ gap: 12, marginBottom: 28 }}>
                <div style={{ background: 'var(--light)', borderRadius: 12, padding: 16 }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Total Amount</div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 22 }}>
                    {formatINR(t.amount)}
                  </div>
                </div>

                <div style={{ background: 'rgba(232,93,38,0.08)', borderRadius: 12, padding: 16 }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>10% Deposit Paid</div>
                  <div
                    style={{
                      fontFamily: "'Syne', sans-serif",
                      fontWeight: 800,
                      fontSize: 22,
                      color: 'var(--accent)',
                    }}
                  >
                    {formatINR(paidDeposit)}
                  </div>
                </div>

                <div style={{ background: 'var(--info-light)', borderRadius: 12, padding: 16 }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Remaining (on delivery)</div>
                  <div
                    style={{
                      fontFamily: "'Syne', sans-serif",
                      fontWeight: 800,
                      fontSize: 22,
                      color: 'var(--info)',
                    }}
                  >
                    {formatINR(t.amount - paidDeposit)}
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    marginBottom: 16,
                  }}
                >
                  Order Timeline
                </div>
                <Timeline steps={t.timeline} />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}