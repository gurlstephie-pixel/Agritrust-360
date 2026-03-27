// src/pages/trader/MyOrders.jsx

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../hooks/useAuth.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatINR, formatDate } from '../../lib/utils.js'

export default function MyOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (!user?.id) {
      setErrorMsg("Please sign in to view your orders");
      setLoading(false);
      return;
    }

    const fetchOrders = async () => {
      setLoading(true);
      setErrorMsg(null);

      try {
        const { data, error } = await supabase
          .from('transactions')
          .select(`
            id,
            listing_id,
            farmer_id,
            farmer_name,
            crop,
            quantity_kg,
            agreed_price_per_kg,
            total_amount,
            status,
            escrow_status,
            created_at,
            farmer:profiles!farmer_id (
              name
            ),
            listings (
              crop,
              image_url,
              farmer_name,
              location
            )
          `)
          .eq('trader_id', user.id)   // ← This is for trader view (buyer)
          // .eq('farmer_id', user.id) // Uncomment this line for farmer view
          .order('created_at', { ascending: false });

        if (error) throw error;

        console.log("Fetched orders from transactions:", data); // ← Debug log

        setOrders(data || []);
      } catch (err) {
        console.error("Orders fetch error:", err.message, err.details, err.hint);
        setErrorMsg("Failed to load orders. " + (err.message || ""));
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user?.id]);

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#6b7280', fontSize: 18 }}>Loading your orders...</div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626' }}>
        <h3>Error</h3>
        <p>{errorMsg}</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon="📦"
        title="No orders yet"
        description="Win a bid and your escrow-protected orders will appear here."
      />
    );
  }

  return (
    <div style={{ padding: '32px' }}>
      <h2 style={{ marginBottom: '32px', fontSize: '28px', fontWeight: 700 }}>
        My Orders
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {orders.map((order) => (
          <div
            key={order.id}
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: '16px',
              padding: '24px',
              background: '#fff',
              boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: 22 }}>
                {order.crop || order.listings?.crop || 'Order'}
              </h3>
              <span
                style={{
                  padding: '8px 16px',
                  borderRadius: '999px',
                  fontSize: 14,
                  fontWeight: 600,
                  background: order.status === 'completed' ? '#dcfce7' : '#fef3c7',
                  color: order.status === 'completed' ? '#166534' : '#d97706'
                }}
              >
                {order.status?.toUpperCase() || 'PENDING'}
              </span>
            </div>

            {order.listings?.image_url && (
              <img
                src={order.listings.image_url}
                alt={order.crop}
                style={{
                  width: '100%',
                  height: '180px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  marginBottom: '20px'
                }}
              />
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Farmer</div>
                <div style={{ fontWeight: 600, fontSize: 18 }}>
                  {order.farmer_name || order.farmer?.name || order.listings?.farmer_name || 'Unknown Farmer'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Quantity</div>
                <div style={{ fontWeight: 600, fontSize: 18 }}>
                  {order.quantity_kg?.toLocaleString() || '?'} kg
                </div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Price</div>
                <div style={{ fontWeight: 600, fontSize: 18 }}>
                  ₹{order.agreed_price_per_kg?.toFixed(2) || '?'} /kg
                </div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Total</div>
                <div style={{ fontWeight: 600, fontSize: 18 }}>
                  ₹{order.total_amount?.toLocaleString() || '?'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Escrow Status</div>
                <div style={{ fontWeight: 600, fontSize: 18 }}>
                  {order.escrow_status?.toUpperCase() || 'PENDING'}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 14, color: '#6b7280' }}>
              Created: {formatDate(order.created_at)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
