import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api.js';
import AdminView from './components/AdminView.jsx';
import AuthDialog from './components/AuthDialog.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutDialog from './components/CheckoutDialog.jsx';
import OrdersView from './components/OrdersView.jsx';
import ProductCard from './components/ProductCard.jsx';
import ProductDialog from './components/ProductDialog.jsx';

const emptyCart = {
  items: [],
  total: 0,
  currency: null,
  canCheckout: false,
};

function readStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem('ecom.user') || 'null');
  } catch {
    return null;
  }
}

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem('ecom.token') || '');
  const [user, setUser] = useState(readStoredUser);
  const [view, setView] = useState('shop');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(emptyCart);
  const [productError, setProductError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [refreshCatalog, setRefreshCatalog] = useState(0);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [notice, setNotice] = useState(null);

  const cartCount = useMemo(
    () => cart.items.reduce((total, item) => total + item.quantity, 0),
    [cart.items],
  );
  const heroProducts = products.filter((product) => product.images?.[0]).slice(0, 3);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    apiRequest('/api/categories')
      .then((result) => {
        if (active) {
          setCategories(result.data || []);
          setCategoryError('');
        }
      })
      .catch((error) => {
        if (active) {
          setCategoryError(error.message);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: '12',
      sort,
    });
    if (search) params.set('search', search);
    if (categoryFilter) params.set('category', categoryFilter);

    setLoadingProducts(true);
    apiRequest(`/api/products?${params.toString()}`)
      .then((result) => {
        if (active) {
          setProducts(result.data || []);
          setPagination(result.pagination || null);
          setProductError('');
        }
      })
      .catch((error) => {
        if (active) {
          setProductError(error.message);
          setProducts([]);
          setPagination(null);
        }
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [page, sort, search, categoryFilter, refreshCatalog]);

  useEffect(() => {
    let active = true;

    if (!token) {
      setCart(emptyCart);
      return () => {
        active = false;
      };
    }

    apiRequest('/api/cart', { token })
      .then((result) => {
        if (active) setCart(result.data || emptyCart);
      })
      .catch((error) => {
        if (active) showNotice(error.message, 'error');
      });

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 4200);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;

    apiRequest('/api/auth/me', { token })
      .then((result) => {
        if (active && result.user) {
          setUser(result.user);
          sessionStorage.setItem('ecom.user', JSON.stringify(result.user));
        }
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          signOut(false);
        } else {
          showNotice(error.message, 'error');
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  function showNotice(message, type = 'success') {
    setNotice({ message, type });
  }

  function handleAuthenticated(result) {
    sessionStorage.setItem('ecom.token', result.accessToken);
    sessionStorage.setItem('ecom.user', JSON.stringify(result.user));
    setToken(result.accessToken);
    setUser(result.user);
    setAuthOpen(false);
    showNotice(`Welcome${result.user?.name ? `, ${result.user.name}` : ''}.`, 'success');
  }

  function signOut(showMessage = true) {
    sessionStorage.removeItem('ecom.token');
    sessionStorage.removeItem('ecom.user');
    setToken('');
    setUser(null);
    setCart(emptyCart);
    setView('shop');
    setCartOpen(false);
    if (showMessage) showNotice('You have signed out.', 'success');
  }

  function requestLogin() {
    setAuthOpen(true);
  }

  async function addToCart(product) {
    if (!token) {
      showNotice('Sign in to add items to your bag.', 'error');
      requestLogin();
      return;
    }

    setCartBusy(true);
    try {
      const result = await apiRequest('/api/cart/items', {
        method: 'POST',
        token,
        body: { productId: product._id, quantity: 1 },
      });
      setCart(result.data || emptyCart);
      showNotice(`${product.name} added to your bag.`, 'success');
    } catch (error) {
      showNotice(error.message, 'error');
    } finally {
      setCartBusy(false);
    }
  }

  async function updateCartQuantity(productId, quantity) {
    setCartBusy(true);
    try {
      const result = await apiRequest(`/api/cart/items/${productId}`, {
        method: 'PATCH',
        token,
        body: { quantity },
      });
      setCart(result.data || emptyCart);
    } catch (error) {
      showNotice(error.message, 'error');
    } finally {
      setCartBusy(false);
    }
  }

  async function removeCartItem(productId) {
    setCartBusy(true);
    try {
      const result = await apiRequest(`/api/cart/items/${productId}`, {
        method: 'DELETE',
        token,
      });
      setCart(result.data || emptyCart);
    } catch (error) {
      showNotice(error.message, 'error');
    } finally {
      setCartBusy(false);
    }
  }

  async function clearCart() {
    setCartBusy(true);
    try {
      const result = await apiRequest('/api/cart', {
        method: 'DELETE',
        token,
      });
      setCart(result.data || emptyCart);
    } catch (error) {
      showNotice(error.message, 'error');
    } finally {
      setCartBusy(false);
    }
  }

  function handleOrderPlaced(order, paymentNotice) {
    setCheckoutOpen(false);
    setCartOpen(false);
    setCart(emptyCart);
    setView('orders');
    setRefreshCatalog((value) => value + 1);
    showNotice(
      `Order ${order._id.slice(-8).toUpperCase()} placed. ${paymentNotice}`,
      paymentNotice.startsWith('Order placed, but') ? 'error' : 'success',
    );
  }

  function openCategory(categoryId) {
    setCategoryFilter(categoryId);
    setPage(1);
    setView('shop');
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  }

  function renderContent() {
    if (view === 'orders') {
      return token ? (
        <OrdersView token={token} onMessage={showNotice} />
      ) : (
        <section className="content-section signed-out-state">
          <div className="empty-state">
            <span className="eyebrow">YOUR ACCOUNT</span>
            <h2>Sign in to see your orders.</h2>
            <button className="button button-dark" type="button" onClick={requestLogin}>Sign in</button>
          </div>
        </section>
      );
    }

    if (view === 'admin') {
      return <AdminView token={token} onMessage={showNotice} />;
    }

    return (
      <>
        <section className="hero-section">
          <div className="hero-copy">
            <span className="hero-kicker"><span className="kicker-dot" /> THE EVERYDAY EDIT</span>
            <h1>Find the<br /><em>good stuff.</em></h1>
            <p>A thoughtful collection of everyday essentials, made easier to discover.</p>
            <button
              className="button button-lime"
              type="button"
              onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Explore the collection <span aria-hidden="true">↘</span>
            </button>
            <div className="hero-proof">
              <span className="proof-stars">★★★★★</span>
              <span>Good finds. Straightforward shopping.</span>
            </div>
          </div>
          <div
            className={`hero-art${heroProducts.length === 3 ? ' hero-art-products' : ''}`}
            aria-label="E-COM featured collection"
          >
            {heroProducts.length === 3 ? (
              <>
                {heroProducts.map((product) => (
                  <div className="hero-product-tile" key={product.slug}>
                    <img src={product.images[0]} alt="" loading="eager" />
                    <span>{product.name}</span>
                  </div>
                ))}
                <div className="hero-stamp">E<br /><small>COM</small></div>
              </>
            ) : (
              <>
                <div className="hero-sun" />
                <div className="hero-shape hero-shape-one" />
                <div className="hero-shape hero-shape-two" />
                <div className="hero-note">
                  <span>CURATED FOR</span>
                  <strong>your everyday</strong>
                </div>
                <div className="hero-stamp">E<br /><small>COM</small></div>
              </>
            )}
            <span className="hero-art-caption">LESS SCROLLING. BETTER FINDING.</span>
          </div>
          <div className="hero-index"><span>01</span><span className="index-line" /><span>03</span></div>
        </section>

        <section className="promise-row" aria-label="Store benefits">
          <div><span className="promise-icon">✳</span><span><strong>Thoughtful picks</strong><small>Products worth keeping</small></span></div>
          <div><span className="promise-icon">↗</span><span><strong>Easy to explore</strong><small>Search, filter, discover</small></span></div>
          <div><span className="promise-icon">◌</span><span><strong>Orders in one place</strong><small>Clear status updates</small></span></div>
        </section>

        <section className="shop-section content-section" id="shop">
          <div className="section-heading shop-heading">
            <div>
              <span className="eyebrow">A LITTLE LESS ORDINARY</span>
              <h2>Shop the collection<span className="heading-period">.</span></h2>
            </div>
            <div className="shop-tools">
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search the edit"
                  aria-label="Search products"
                />
              </label>
              <label className="sort-select">
                <span className="visually-hidden">Sort products</span>
                <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="price_desc">Price: high to low</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>
              </label>
            </div>
          </div>
          <div className="category-filter">
            <button
              className={!categoryFilter ? 'category-pill active' : 'category-pill'}
              type="button"
              onClick={() => { setCategoryFilter(''); setPage(1); }}
            >
              All finds
            </button>
            {categories.map((category) => (
              <button
                className={categoryFilter === category._id ? 'category-pill active' : 'category-pill'}
                key={category._id}
                type="button"
                onClick={() => { setCategoryFilter(category._id); setPage(1); }}
              >
                {category.name}
              </button>
            ))}
            {categoryError && <span className="inline-error">{categoryError}</span>}
          </div>

          {productError && (
            <div className="notice notice-error catalog-notice" role="alert">
              <span>{productError}</span>
              <button className="text-button" type="button" onClick={() => setRefreshCatalog((value) => value + 1)}>Try again</button>
            </div>
          )}
          {loadingProducts ? (
            <div className="product-grid">
              {Array.from({ length: 8 }, (_, index) => <div className="product-skeleton" key={index} />)}
            </div>
          ) : products.length ? (
            <div className="product-grid">
              {products.map((product, index) => (
                <ProductCard
                  product={product}
                  index={index}
                  key={product._id}
                  onOpen={setSelectedProduct}
                  onAdd={addToCart}
                  busy={cartBusy}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state catalog-empty">
              <span className="empty-mark">✳</span>
              <h3>{productError ? 'The collection could not load.' : 'Nothing here just yet.'}</h3>
              <p>{productError ? 'Check that the backend and database are available, then try again.' : 'Try another search or category.'}</p>
              {!productError && (
                <button className="button button-outline" type="button" onClick={() => { setSearchInput(''); setCategoryFilter(''); }}>
                  Clear filters
                </button>
              )}
            </div>
          )}
          {pagination?.totalPages > 1 && (
            <div className="pagination-row">
              <button className="button button-outline" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>← Previous</button>
              <span>Page {pagination.page} of {pagination.totalPages}</span>
              <button className="button button-outline" type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next →</button>
            </div>
          )}
        </section>

        <section className="category-feature">
          <div>
            <span className="eyebrow">MADE FOR THE MOMENTS IN BETWEEN</span>
            <h2>Small upgrades.<br /><em>Better everyday.</em></h2>
            <p>Browse a collection designed to make the everyday feel a little more considered.</p>
          </div>
          <div className="category-feature-right">
            <span className="feature-orbit orbit-one" />
            <span className="feature-orbit orbit-two" />
            <span className="feature-symbol">E</span>
            <button className="feature-link" type="button" onClick={() => { setCategoryFilter(''); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
              See everything <span>↗</span>
            </button>
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="app-shell">
      <div className="announcement-bar">
        <span>GOOD THINGS, FOUND HERE</span>
        <span className="announcement-center">A considered way to shop online</span>
        <span className="announcement-right">EST. E-COM <i>✳</i></span>
      </div>
      <header className="site-header">
        <a className="brand" href="/" onClick={(event) => { event.preventDefault(); setView('shop'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
         <img className="brand-logo" src="/e-com-logo.svg" alt="E-COM — Everyday, considered" />
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'shop' ? 'nav-link active' : 'nav-link'} type="button" onClick={() => setView('shop')}>Shop</button>
          <button className={view === 'orders' ? 'nav-link active' : 'nav-link'} type="button" onClick={() => {
            if (!token) { requestLogin(); return; }
            setView('orders');
          }}>My orders</button>
          {user?.role === 'admin' && (
            <button className={view === 'admin' ? 'nav-link active' : 'nav-link'} type="button" onClick={() => setView('admin')}>Admin</button>
          )}
        </nav>
        <div className="header-actions">
          <button className="icon-action account-action" type="button" onClick={token ? () => signOut() : requestLogin}>
            <span className="action-icon">{token ? (user?.name?.slice(0, 1).toUpperCase() || 'U') : '↗'}</span>
            <span>{token ? 'Sign out' : 'Sign in'}</span>
          </button>
          <button className="icon-action bag-action" type="button" onClick={() => {
            if (!token) { requestLogin(); return; }
            setCartOpen(true);
          }}>
            <span className="action-icon">⌑</span>
            <span>Bag</span>
            <b className="bag-count">{cartCount}</b>
          </button>
        </div>
      </header>

      <main>
        {renderContent()}
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <a className="brand footer-brand" href="/" onClick={(event) => { event.preventDefault(); setView('shop'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
           <img className="brand-logo" src="/e-com-logo.svg" alt="E-COM — Everyday, considered" />
          </a>
          <p>Good finds for the way you live.</p>
          <button className="footer-top" type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top ↑</button>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} E-COM</span>
          <span>Thoughtfully made for everyday.</span>
          <span>Built with care <b>✳</b></span>
        </div>
      </footer>

      {notice && (
        <div className={`toast toast-${notice.type}`} role="status">
          <span>{notice.type === 'error' ? '!' : '✓'}</span>{notice.message}
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss">×</button>
        </div>
      )}

      {authOpen && (
        <AuthDialog
          onClose={() => setAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
        />
      )}
      {cartOpen && (
        <CartDrawer
          cart={cart}
          busy={cartBusy}
          onClose={() => setCartOpen(false)}
          onQuantity={updateCartQuantity}
          onRemove={removeCartItem}
          onClear={clearCart}
          onCheckout={() => setCheckoutOpen(true)}
        />
      )}
      {checkoutOpen && (
        <CheckoutDialog
          cart={cart}
          token={token}
          onClose={() => setCheckoutOpen(false)}
          onPlaced={handleOrderPlaced}
        />
      )}
      {selectedProduct && (
        <ProductDialog
          product={selectedProduct}
          token={token}
          onClose={() => setSelectedProduct(null)}
          onAdd={addToCart}
          onRequestLogin={requestLogin}
        />
      )}
    </div>
  );
}
