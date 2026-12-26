import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import { formatMoney } from '../format.js';

export default function OrdersView({ token, onMessage }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiRequest('/api/orders/my?page=1&limit=50', { token });
      setOrders(result.data || []);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function cancelOrder(orderId) {
    setBusyOrderId(orderId);
    try {
      await apiRequest(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        token,
      });
      onMessage('Order cancelled and inventory restored.', 'success');
      await loadOrders();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyOrderId('');
    }
  }

  return (
    <section className="content-section orders-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR E-COM JOURNEY</span>
          <h1>Order history</h1>
        </div>
        <button className="button button-outline" type="button" onClick={loadOrders} disabled={loading}>
          Refresh orders
        </button>
      </div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {loading ? (
        <div className="loading-state">Loading your orders…</div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-mark">↗</span>
          <h3>No orders yet.</h3>
          <p>Your next favorite thing is waiting in the shop.</p>
        </div>
      ) : (
        <div className="order-list">
          {orders.map((order) => (
            <article className="order-card" key={order._id}>
              <div className="order-card-head">
                <div>
                  <span className="eyebrow">ORDER · {order._id.slice(-8).toUpperCase()}</span>
                  <h3>{new Date(order.createdAt).toLocaleDateString()}</h3>
                </div>
                <span className={`status-pill status-${order.status}`}>{order.status}</span>
              </div>
              <div className="order-items">
                {order.items.map((item, index) => (
                  <div className="order-line" key={`${item.product}-${index}`}>
                    <span>{item.productName} <small>× {item.quantity}</small></span>
                    <strong>{formatMoney(item.unitPrice * item.quantity, order.currency)}</strong>
                  </div>
                ))}
              </div>
              <div className="order-card-foot">
                <span>Payment: <strong>{order.paymentStatus || 'unpaid'}</strong></span>
                <strong className="order-total">{formatMoney(order.total, order.currency)}</strong>
                {['pending', 'processing'].includes(order.status) && (
                  <button
                    className="text-button danger-text"
                    type="button"
                    disabled={busyOrderId === order._id}
                    onClick={() => cancelOrder(order._id)}
                  >
                    {busyOrderId === order._id ? 'Cancelling…' : 'Cancel order'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
