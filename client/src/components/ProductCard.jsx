import { formatMoney } from '../format.js';

function ProductArtwork({ product, index }) {
  const image = product.images?.[0];

  if (image) {
    return (
      <div className="product-artwork">
        <img
          src={image}
          alt={product.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.hidden = true;
            event.currentTarget.nextElementSibling.hidden = false;
          }}
        />
        <div className={`art-fallback art-tone-${index % 4}`} hidden>
          <span>{product.name.slice(0, 1).toUpperCase()}</span>
          <small>{product.category?.name || 'E-COM EDIT'}</small>
        </div>
      </div>
    );
  }

  return (
    <div className={`product-artwork art-fallback art-tone-${index % 4}`}>
      <span>{product.name.slice(0, 1).toUpperCase()}</span>
      <small>{product.category?.name || 'E-COM EDIT'}</small>
    </div>
  );
}

export default function ProductCard({
  product,
  index,
  onOpen,
  onAdd,
  busy,
}) {
  const outOfStock = product.stock < 1;

  return (
    <article className="product-card">
      <button
        className="product-card-open"
        type="button"
        onClick={() => onOpen(product)}
        aria-label={`View ${product.name}`}
      >
        <ProductArtwork product={product} index={index} />
        <span className="product-category">
          {product.category?.name || 'Everyday'}
        </span>
        <span className="product-name">{product.name}</span>
        <span className="product-description">
          {product.description}
        </span>
      </button>
      <div className="product-card-bottom">
        <div>
          <strong>{formatMoney(product.price, product.currency)}</strong>
          <span className={outOfStock ? 'stock stock-out' : 'stock'}>
            {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
          </span>
        </div>
        <button
          className="round-add"
          type="button"
          aria-label={`Add ${product.name} to cart`}
          disabled={outOfStock || busy}
          onClick={() => onAdd(product)}
        >
          {busy ? '…' : '+'}
        </button>
      </div>
    </article>
  );
}
