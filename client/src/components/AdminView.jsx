import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import { formatMoney, nextOrderStatuses, slugify } from '../format.js';

const emptyProduct = {
  name: '',
  slug: '',
  description: '',
  price: '',
  currency: 'BDT',
  stock: '0',
  category: '',
  images: '',
};

export default function AdminView({ token, onMessage }) {
  const [section, setSection] = useState('overview');
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [editingProductId, setEditingProductId] = useState('');
  const [categoryForm, setCategoryForm] = useState({ name: '', slug: '', description: '' });
  const [editingCategoryId, setEditingCategoryId] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsResult, productsResult, categoriesResult, ordersResult, usersResult] =
        await Promise.all([
          apiRequest('/api/admin/dashboard/stats', { token }),
          apiRequest('/api/products?page=1&limit=100', { token }),
          apiRequest('/api/categories', { token }),
          apiRequest('/api/orders?page=1&limit=50', { token }),
          apiRequest('/api/admin/users?page=1&limit=50', { token }),
        ]);

      setStats(statsResult.data);
      setProducts(productsResult.data || []);
      setCategories(categoriesResult.data || []);
      setOrders(ordersResult.data || []);
      setUsers(usersResult.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function editProduct(product) {
    setEditingProductId(product._id);
    setProductForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: String(product.price),
      currency: product.currency,
      stock: String(product.stock),
      category: product.category?._id || product.category || '',
      images: (product.images || []).join(', '),
    });
    setSection('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveProduct(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      ...productForm,
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      images: productForm.images
        .split(',')
        .map((image) => image.trim())
        .filter(Boolean),
    };

    try {
      await apiRequest(
        editingProductId
          ? `/api/products/${editingProductId}`
          : '/api/products',
        {
          method: editingProductId ? 'PATCH' : 'POST',
          token,
          body,
        },
      );
      setProductForm(emptyProduct);
      setEditingProductId('');
      onMessage(editingProductId ? 'Product updated.' : 'Product created.', 'success');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deactivateProduct(productId) {
    if (!window.confirm('Deactivate this product? It will no longer appear in the shop.')) {
      return;
    }

    try {
      await apiRequest(`/api/products/${productId}`, { method: 'DELETE', token });
      onMessage('Product deactivated.', 'success');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveCategory(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest(
        editingCategoryId
          ? `/api/categories/${editingCategoryId}`
          : '/api/categories',
        {
        method: editingCategoryId ? 'PATCH' : 'POST',
        token,
        body: categoryForm,
        },
      );
      setCategoryForm({ name: '', slug: '', description: '' });
      const wasEditing = Boolean(editingCategoryId);
      setEditingCategoryId('');
      onMessage(wasEditing ? 'Category updated.' : 'Category created.', 'success');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function editCategory(category) {
    setEditingCategoryId(category._id);
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deactivateCategory(categoryId) {
    if (!window.confirm('Deactivate this category?')) {
      return;
    }

    try {
      await apiRequest(`/api/categories/${categoryId}`, {
        method: 'DELETE',
        token,
      });
      onMessage('Category deactivated.', 'success');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function setOrderStatus(orderId, status) {
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      onMessage('Order status updated.', 'success');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function setUserRole(userId, role) {
    try {
      await apiRequest(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        token,
        body: { role },
      });
      onMessage('User role updated.', 'success');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deactivateUser(userId) {
    if (!window.confirm('Deactivate this user account?')) {
      return;
    }

    try {
      await apiRequest(`/api/admin/users/${userId}`, { method: 'DELETE', token });
      onMessage('User deactivated.', 'success');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const tabs = [
    ['overview', 'Overview'],
    ['catalog', 'Catalog'],
    ['orders', 'Orders'],
    ['users', 'Users'],
  ];

  return (
    <section className="content-section admin-page">
      <div className="admin-heading">
        <div>
          <span className="eyebrow">E-COM CONTROL ROOM</span>
          <h1>Admin dashboard</h1>
          <p>Manage the store with a clear view of what is happening.</p>
        </div>
        <button className="button button-outline" type="button" onClick={loadDashboard} disabled={loading}>
          Refresh data
        </button>
      </div>
      <nav className="admin-tabs" aria-label="Admin sections">
        {tabs.map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={section === key ? 'active' : ''}
            onClick={() => setSection(key)}
          >
            {label}
          </button>
        ))}
      </nav>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {loading && !stats ? (
        <div className="loading-state">Loading store data…</div>
      ) : (
        <>
          {section === 'overview' && (
            <div className="admin-overview">
              <div className="metric-grid">
                <Metric label="Active products" value={stats?.products?.active ?? '—'} note="Available in the shop" />
                <Metric label="Orders" value={stats?.orders?.total ?? '—'} note="Across every status" />
                <Metric label="Customers" value={stats?.users?.active ?? '—'} note="Active accounts" />
                <Metric label="Paid orders" value={stats?.revenue?.completedAndPaidOrderCount ?? '—'} note="Delivered and paid" />
              </div>
              <section className="admin-panel">
                <div className="panel-heading">
                  <div><span className="eyebrow">LATEST</span><h2>Recent orders</h2></div>
                  <button className="text-button" type="button" onClick={() => setSection('orders')}>View all →</button>
                </div>
                <OrderTable orders={orders.slice(0, 5)} onStatusChange={setOrderStatus} />
              </section>
              <section className="admin-panel">
                <div className="panel-heading">
                  <div><span className="eyebrow">REVENUE</span><h2>Completed &amp; paid</h2></div>
                </div>
                {stats?.revenue?.revenueByCurrency?.length ? (
                  <div className="revenue-list">
                    {stats.revenue.revenueByCurrency.map((item) => (
                      <div className="revenue-row" key={item.currency}>
                        <span>{item.currency}</span>
                        <strong>{formatMoney(item.revenue, item.currency)}</strong>
                        <small>{item.orderCount} orders</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted-copy">No completed paid revenue to show yet.</p>
                )}
              </section>
            </div>
          )}

          {section === 'catalog' && (
            <div className="admin-columns">
              <section className="admin-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">{editingProductId ? 'EDIT ITEM' : 'NEW ITEM'}</span>
                    <h2>{editingProductId ? 'Update product' : 'Add a product'}</h2>
                  </div>
                </div>
                <form className="form-stack admin-form" onSubmit={saveProduct}>
                  <label>Product name
                    <input required minLength={2} maxLength={160} value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value, ...(editingProductId ? {} : { slug: slugify(event.target.value) }) })} />
                  </label>
                  <label>Slug
                    <input required value={productForm.slug} onChange={(event) => setProductForm({ ...productForm, slug: event.target.value })} />
                  </label>
                  <label>Description
                    <textarea required minLength={10} maxLength={10000} rows={3} value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} />
                  </label>
                  <div className="form-grid">
                    <label>Price
                      <input required type="number" min="0" step="0.01" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} />
                    </label>
                    <label>Stock
                      <input required type="number" min="0" step="1" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} />
                    </label>
                  </div>
                  <label>Category
                    <select required value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })}>
                      <option value="">Choose a category</option>
                      {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
                    </select>
                  </label>
                  <label>Image URLs <span className="field-hint">Separate multiple URLs with commas.</span>
                    <input value={productForm.images} onChange={(event) => setProductForm({ ...productForm, images: event.target.value })} placeholder="https://example.com/image.jpg" />
                  </label>
                  <div className="button-row">
                    <button className="button button-dark" type="submit" disabled={busy || categories.length === 0}>
                      {busy ? 'Saving…' : editingProductId ? 'Save changes' : 'Create product'}
                    </button>
                    {editingProductId && (
                      <button className="button button-outline" type="button" onClick={() => { setEditingProductId(''); setProductForm(emptyProduct); }}>
                        Cancel edit
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="admin-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">{editingCategoryId ? 'EDIT CATEGORY' : 'ORGANIZE'}</span>
                    <h2>{editingCategoryId ? 'Update category' : 'Categories'}</h2>
                  </div>
                </div>
                <form className="form-stack category-form" onSubmit={saveCategory}>
                  <label>Category name
                    <input required minLength={2} maxLength={100} value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value, slug: slugify(event.target.value) })} />
                  </label>
                  <label>Slug
                    <input required value={categoryForm.slug} onChange={(event) => setCategoryForm({ ...categoryForm, slug: event.target.value })} />
                  </label>
                  <label>Description
                    <input maxLength={1000} value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} />
                  </label>
                  <div className="button-row">
                    <button className="button button-outline" type="submit" disabled={busy}>
                      {editingCategoryId ? 'Save category' : 'Add category'}
                    </button>
                    {editingCategoryId && (
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={() => {
                          setEditingCategoryId('');
                          setCategoryForm({ name: '', slug: '', description: '' });
                        }}
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>
                </form>
                <div className="category-list">
                  {categories.map((category) => (
                    <div className="category-admin-row" key={category._id}>
                      <span className="category-chip">{category.name}</span>
                      <button className="text-button" type="button" onClick={() => editCategory(category)}>Edit</button>
                      <button className="text-button danger-text" type="button" onClick={() => deactivateCategory(category._id)}>Deactivate</button>
                    </div>
                  ))}
                  {categories.length === 0 && <p className="muted-copy">Create a category before adding products.</p>}
                </div>
              </section>

              <section className="admin-panel admin-panel-wide">
                <div className="panel-heading">
                  <div><span className="eyebrow">IN THE SHOP</span><h2>Products</h2></div>
                </div>
                <div className="table-scroll">
                  <table className="data-table">
                    <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product._id}>
                          <td><strong>{product.name}</strong><small>{product.slug}</small></td>
                          <td>{product.category?.name || '—'}</td>
                          <td>{formatMoney(product.price, product.currency)}</td>
                          <td>{product.stock}</td>
                          <td>
                            <div className="table-actions">
                              <button className="text-button" type="button" onClick={() => editProduct(product)}>Edit</button>
                              <button className="text-button danger-text" type="button" onClick={() => deactivateProduct(product._id)}>Deactivate</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {products.length === 0 && <p className="muted-copy table-empty">No active products yet.</p>}
                </div>
              </section>
            </div>
          )}

          {section === 'orders' && (
            <section className="admin-panel">
              <div className="panel-heading">
                <div><span className="eyebrow">FULFILLMENT</span><h2>All orders</h2></div>
              </div>
              <OrderTable orders={orders} onStatusChange={setOrderStatus} />
            </section>
          )}

          {section === 'users' && (
            <section className="admin-panel">
              <div className="panel-heading">
                <div><span className="eyebrow">PEOPLE</span><h2>Customer accounts</h2></div>
              </div>
              <div className="table-scroll">
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {users.map((account) => (
                      <tr key={account.id}>
                        <td><strong>{account.name}</strong></td>
                        <td>{account.email}</td>
                        <td>
                          <select
                            aria-label={`Role for ${account.name}`}
                            value={account.role}
                            disabled={!account.isActive}
                            onChange={(event) => setUserRole(account.id, event.target.value)}
                          >
                            <option value="customer">Customer</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td><span className={`status-pill ${account.isActive ? 'status-active' : 'status-cancelled'}`}>{account.isActive ? 'active' : 'inactive'}</span></td>
                        <td>
                          {account.isActive && (
                            <button className="text-button danger-text" type="button" onClick={() => deactivateUser(account.id)}>Deactivate</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {users.length === 0 && <p className="muted-copy table-empty">No users found.</p>}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}

function Metric({ label, value, note }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function OrderTable({ orders, onStatusChange }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Next step</th></tr></thead>
        <tbody>
          {orders.map((order) => {
            const nextStatuses = nextOrderStatuses(order.status);
            return (
              <tr key={order._id}>
                <td><strong>#{order._id.slice(-8).toUpperCase()}</strong><small>{new Date(order.createdAt).toLocaleDateString()}</small></td>
                <td>{order.user?.name || 'Customer'}</td>
                <td>{formatMoney(order.total, order.currency)}</td>
                <td><span className={`status-pill status-${order.status}`}>{order.status}</span></td>
                <td>
                  {nextStatuses.length > 0 ? (
                    <select
                      aria-label={`Update order ${order._id}`}
                      value=""
                      onChange={(event) => onStatusChange(order._id, event.target.value)}
                    >
                      <option value="" disabled>Update…</option>
                      {nextStatuses.map((status) => <option value={status} key={status}>{status}</option>)}
                    </select>
                  ) : <span className="muted-copy">Complete</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {orders.length === 0 && <p className="muted-copy table-empty">No orders yet.</p>}
    </div>
  );
}
