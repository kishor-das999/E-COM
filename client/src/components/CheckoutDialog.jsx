import { useState } from 'react';
import { apiRequest } from '../api.js';
import { formatMoney } from '../format.js';

const emptyAddress = {
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
};

export default function CheckoutDialog({ cart, token, onClose, onPlaced }) {
  const [address, setAddress] = useState(emptyAddress);
  const [provider, setProvider] = useState('cash_on_delivery');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function updateAddress(event) {
    setAddress((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }

  async function submitOrder(event) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const result = await apiRequest('/api/orders', {
        method: 'POST',
        token,
        body: { shippingAddress: address },
      });
      const order = result.data;
      let paymentNotice = '';

      try {
        await apiRequest(`/api/orders/${order._id}/payments`, {
          method: 'POST',
          token,
          body: { provider },
        });
        paymentNotice =
          provider === 'simulated'
            ? 'A simulated payment record was created. No money was charged.'
            : 'Cash on Delivery payment record created.';
      } catch (paymentError) {
        paymentNotice = `Order placed, but the payment record could not be created: ${paymentError.message}`;
      }

      onPlaced(order, paymentNotice);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="dialog checkout-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="dialog-close" type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
        <span className="eyebrow">ALMOST YOURS</span>
        <h2 id="checkout-title">Delivery details</h2>
        <p className="dialog-copy">
          Order total: <strong>{formatMoney(cart.total, cart.currency || 'BDT')}</strong>
        </p>
        <form className="form-stack" onSubmit={submitOrder}>
          <div className="form-grid">
            <label>
              Full name
              <input name="fullName" autoComplete="name" value={address.fullName} onChange={updateAddress} required maxLength={100} />
            </label>
            <label>
              Phone
              <input name="phone" autoComplete="tel" value={address.phone} onChange={updateAddress} required maxLength={30} />
            </label>
          </div>
          <label>
            Street address
            <input name="street" autoComplete="street-address" value={address.street} onChange={updateAddress} required maxLength={200} />
          </label>
          <div className="form-grid">
            <label>
              City
              <input name="city" autoComplete="address-level2" value={address.city} onChange={updateAddress} required maxLength={100} />
            </label>
            <label>
              State / region
              <input name="state" autoComplete="address-level1" value={address.state} onChange={updateAddress} required maxLength={100} />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Postal code
              <input name="postalCode" autoComplete="postal-code" value={address.postalCode} onChange={updateAddress} required maxLength={20} />
            </label>
            <label>
              Country
              <input name="country" autoComplete="country-name" value={address.country} onChange={updateAddress} required maxLength={100} />
            </label>
          </div>
          <fieldset className="payment-options">
            <legend>Payment option</legend>
            <label className="payment-choice">
              <input
                type="radio"
                name="provider"
                value="cash_on_delivery"
                checked={provider === 'cash_on_delivery'}
                onChange={(event) => setProvider(event.target.value)}
              />
              <span><strong>Cash on Delivery</strong><small>Pay when your order arrives.</small></span>
            </label>
            <label className="payment-choice">
              <input
                type="radio"
                name="provider"
                value="simulated"
                checked={provider === 'simulated'}
                onChange={(event) => setProvider(event.target.value)}
              />
              <span><strong>Simulated payment</strong><small>Demo record only. No real transaction.</small></span>
            </label>
          </fieldset>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark button-wide" type="submit" disabled={busy}>
            {busy ? 'Placing order…' : 'Place order'}
          </button>
        </form>
      </section>
    </div>
  );
}
