import { formatMoney } from '../format.js';

export default function CartDrawer({
  cart,
  onClose,
  onQuantity,
  onRemove,
  onClear,
  onCheckout,
  busy,
}) {
  const itemCount = cart.items.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="overlay drawer-overlay" role="presentation" onMouseDown={onClose}>
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <span className="eyebrow">YOUR E-COM EDIT</span>
            <h2 id="cart-title">Your bag <span>({itemCount})</span></h2>
          </div>
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Close bag">
            ×
          </button>
        </div>

        {cart.items.length === 0 ? (
          <div className="empty-state cart-empty">
            <span className="empty-mark">○</span>
            <h3>Your bag is taking a breather.</h3>
            <p>Find something useful, beautiful, or both.</p>
            <button className="button button-dark" type="button" onClick={onClose}>
              Keep browsing
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.items.map((item) => (
                <article className="cart-item" key={item.productId || item.product?.id}>
                  <div className="cart-item-art">
                    {item.product?.images?.[0] ? (
                      <img src={item.product.images[0]} alt="" />
                    ) : (
                      <span>{item.product?.name?.slice(0, 1) || '?'}</span>
                    )}
                  </div>
                  <div className="cart-item-info">
                    <strong>{item.product?.name || 'Unavailable product'}</strong>
                    <span className="muted-copy">
                      {formatMoney(item.unitPrice, item.product?.currency || cart.currency || 'BDT')}
                    </span>
                    {!item.isAvailable && (
                      <span className="stock stock-out">This item is not available to checkout.</span>
                    )}
                    <div className="cart-item-actions">
                      <div className="quantity-stepper" aria-label="Quantity">
                        <button
                          type="button"
                          disabled={busy || item.quantity <= 1}
                          onClick={() => onQuantity(item.productId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          disabled={busy || !item.product || item.quantity >= item.product.stock}
                          onClick={() => onQuantity(item.productId, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="text-button"
                        type="button"
                        disabled={busy || !item.productId}
                        onClick={() => onRemove(item.productId)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <strong className="cart-line-total">
                    {formatMoney(item.lineTotal, item.product?.currency || cart.currency || 'BDT')}
                  </strong>
                </article>
              ))}
            </div>
            <div className="cart-footer">
              <button className="text-button" type="button" disabled={busy} onClick={onClear}>
                Clear bag
              </button>
              <div className="cart-total-line">
                <span>Subtotal</span>
                <strong>{formatMoney(cart.total, cart.currency || 'BDT')}</strong>
              </div>
              <p className="fine-print">Shipping and tax are calculated by the store at checkout.</p>
              <button
                className="button button-dark button-wide"
                type="button"
                disabled={busy || !cart.canCheckout}
                onClick={onCheckout}
              >
                Continue to checkout <span aria-hidden="true">→</span>
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
