import { useState, useEffect } from 'react';
import api from '../../api/axios';
import './Manager.css';
import { enqueueOperation } from '../../utils/offlineQueue';
import StatusPill from '../../components/ui/StatusPill';

// Inline SVG icons - no lucide-react
const STROKE_ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.5',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

function PackageIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
      <path d="M12 12l8-4.5" />
      <path d="M12 12v9" />
      <path d="M12 12L4 7.5" />
    </svg>
  );
}

function PackageCheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M8 2l5.5 3v6L8 14l-5.5-3V5L8 2z" />
      <path d="M4 7.5l3 3 5-5" />
    </svg>
  );
}

function AlertTriangleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M8 2l6.5 11H1.5L8 2z" />
      <path d="M8 6v4" />
      <path d="M8 11.5v.5" />
    </svg>
  );
}

function PackageXIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M8 2l5.5 3v6L8 14l-5.5-3V5L8 2z" />
      <path d="M5.5 5.5l5 5" />
      <path d="M10.5 5.5l-5 5" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M2 9l14-6-6 14-2-6-6-2z" />
    </svg>
  );
}

function FlameIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M7 1c0 2-2 3-2 5 0 1.5 1 2.5 2 3.5 1-1 2-2 2-3.5 0-2-2-3-2-5z" />
      <path d="M4 8c0 2 1.5 3 3 4 1.5-1 3-2 3-4" />
    </svg>
  );
}

function ShoppingCartIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M2 3h.3l1.5 7h8" />
      <circle cx="4.5" cy="11.5" r="1" />
      <circle cx="9.5" cy="11.5" r="1" />
      <path d="M3.5 3L3 1H1" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M3 7h8" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M7 3v8" />
      <path d="M3 7h8" />
    </svg>
  );
}

function VerticalStepper({ value, onChange, min = 1, max = 50 }) {
  const handleIncrement = () => {
    if (value < max) onChange(value + 1);
  };
  
  const handleDecrement = () => {
    if (value > min) onChange(value - 1);
  };
  
  const handleInputChange = (e) => {
    const val = parseInt(e.target.value) || min;
    onChange(Math.max(min, Math.min(max, val)));
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center',
      gap: '2px',
      background: 'var(--color-input-bg)',
      borderRadius: 'var(--radius-sm)',
      padding: '2px',
      border: '1px solid var(--color-card-border)'
    }}>
      <button
        type="button"
        onClick={handleIncrement}
        disabled={value >= max}
        style={{
          width: '28px',
          height: '22px',
          border: 'none',
          background: value >= max ? 'var(--color-neutral-bg)' : 'var(--color-brand)',
          color: value >= max ? 'var(--color-text-muted)' : 'white',
          borderRadius: '4px 4px 0 0',
          cursor: value >= max ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0
        }}
        aria-label="Increase quantity"
      >
        <PlusIcon />
      </button>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={handleInputChange}
        style={{
          width: '36px',
          height: '28px',
          textAlign: 'center',
          border: 'none',
          background: 'transparent',
          fontWeight: 600,
          fontSize: '0.875rem',
          color: 'var(--color-text-primary)',
          MozAppearance: 'textfield'
        }}
        aria-label="Quantity"
      />
      <button
        type="button"
        onClick={handleDecrement}
        disabled={value <= min}
        style={{
          width: '28px',
          height: '22px',
          border: 'none',
          background: value <= min ? 'var(--color-neutral-bg)' : 'var(--color-brand)',
          color: value <= min ? 'var(--color-text-muted)' : 'white',
          borderRadius: '0 0 4px 4px',
          cursor: value <= min ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0
        }}
        aria-label="Decrease quantity"
      >
        <MinusIcon />
      </button>
    </div>
  );
}

function getStockProgressState(quantity) {
  const qty = parseInt(quantity, 10) || 0;
  if (qty === 0) return { level: 'danger', percent: 0 };
  if (qty <= 4) return { level: 'danger', percent: Math.min(100, (qty / 20) * 100) };
  if (qty <= 10) return { level: 'warning', percent: Math.min(100, (qty / 20) * 100) };
  return { level: 'success', percent: Math.min(100, (qty / 20) * 100) };
}

const stockIcons = {
  inStock: PackageCheckIcon,
  lowStock: AlertTriangleIcon,
  critical: AlertTriangleIcon,
  outOfStock: PackageXIcon,
};

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState({});
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    fetchProducts();
    fetchInventory();
  }, []);

  const fetchProducts = async () => {
    try {
      const [productsRes, inventoryRes] = await Promise.all([api.get('/products'), api.get('/inventory')]);
      const availableIds = new Set((inventoryRes.data || []).map((it) => Number(it.product_id)));
      setProducts((productsRes.data || []).filter((p) => availableIds.has(Number(p.id))));
    } catch (err) {
      console.error('Failed to fetch products:', err);
    }
  };

  const fetchInventory = async () => {
    try {
      const response = await api.get('/inventory');
      const inventoryMap = {};
      response.data.forEach(item => {
        inventoryMap[item.product_id] = item;
      });
      setInventory(inventoryMap);
    } catch (err) {
      console.error('Failed to fetch inventory:', err);
    }
  };

  const addToCart = (product, source) => {
    const qty = Math.max(1, quantities[product.id] || 1);
    const existing = cart.find(
      (item) => item.product_id === product.id && item.source === source
    );

    if (existing) {
      setCart(
        cart.map((item) =>
          item.product_id === product.id && item.source === source
            ? { ...item, quantity: item.quantity + qty }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          product_id: product.id,
          name: product.name,
          source,
          quantity: qty,
        },
      ]);
    }
    setQuantities(prev => ({ ...prev, [product.id]: 1 }));
  };

  const updateCartQuantity = (productId, source, change) => {
    setCart(
      cart
        .map((item) => {
          if (item.product_id === productId && item.source === source) {
            const newQty = item.quantity + change;
            return newQty > 0 ? { ...item, quantity: newQty } : item;
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId, source) => {
    setCart(
      cart.filter(
        (item) => !(item.product_id === productId && item.source === source)
      )
    );
  };

  const handleSendBatch = async () => {
    if (cart.length === 0) {
      setMessage({ type: 'warning', text: 'Cart is empty' });
      return;
    }

    setLoading(true);
    try {
      await api.post('/inventory/batches', {
        items: cart,
        notes: 'Batch sent from manager',
      });

      setMessage({ type: 'success', text: 'Batch sent successfully!' });
      setCart([]);
      fetchInventory();

      setTimeout(() => setMessage(null), 5000);
    } catch (err) {
      if (!err.response) {
        const payload = { items: cart, notes: 'Batch sent from manager' };
        const idempotencyKey = `batch-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        await enqueueOperation({ url: '/inventory/batches', method: 'post', data: payload, idempotencyKey });
        setMessage({ type: 'warning', text: 'Offline: batch queued for sync.' });
        setCart([]);
      } else {
        setMessage({
          type: 'danger',
          text: err.response?.data?.error || 'Failed to send batch',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="manager-page">
      <header className="manager-header">
        <div className="manager-header-left">
          <div>
            <h1 className="manager-greeting">Send Inventory Batch</h1>
            <p className="manager-subtitle">Add baked items (made in-house) or purchased items (bought externally)</p>
          </div>
        </div>
      </header>

      {message && (
        <div className={`alert alert-${message.type}`} role="alert" style={{ marginBottom: 'var(--space-md)' }}>
          {message.text}
        </div>
      )}

      <div className="inventory-layout">
        <div className="products-list">
          <div className="card">
            <div className="card-header">
              <h3>Products</h3>
            </div>
            <div className="card-body">
              <div className="products-table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Current Stock</th>
                    <th>Add to Batch</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.filter(p => p.source === 'baked').map((product) => {
                      const currentStock = inventory[product.id]?.quantity || 0;
                      const stockState = getStockProgressState(currentStock);
                      const StockIcon = stockIcons[stockState.level === 'success' ? 'inStock' : stockState.level === 'warning' ? 'lowStock' : currentStock === 0 ? 'outOfStock' : 'critical'];

                      return (
                        <tr key={product.id}>
                          <td>
                            <div className="product-info">
                              <div className="product-name-table">{product.name}</div>
                              <div className="product-category-table">
                                {product.category_name}
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="stock-progress" style={{ gap: '0.5rem' }}>
                              <div className="stock-progress-bar" style={{ width: '60px' }} role="progressbar" aria-valuenow={stockState.percent} aria-valuemin="0" aria-valuemax="100" aria-label={`Stock: ${currentStock} units`}>
                                <div 
                                  className={`stock-progress-fill stock-progress-fill--${stockState.level}`}
                                  style={{ width: `${stockState.percent}%` }}
                                ></div>
                              </div>
                              <span style={{ fontWeight: 600, fontSize: '0.875rem', minWidth: '2rem' }}>{currentStock}</span>
                              <StatusPill stock={parseInt(currentStock)} size="sm" icon={StockIcon} />
                            </div>
                          </td>
                          <td>
                            <div className="add-to-batch-cell" style={{ flexDirection: 'column', gap: '0.25rem', alignItems: 'center' }}>
                              <VerticalStepper
                                value={quantities[product.id] || 1}
                                onChange={(val) => setQuantities(prev => ({ ...prev, [product.id]: val }))}
                                min={1}
                                max={50}
                              />
                              <button
                                className="btn btn-sm btn-baked btn-touch-sm"
                                onClick={() => addToCart(product, 'baked')}
                                aria-label={`Add ${product.name} to batch`}
                              >
                                <FlameIcon />
                                Add to Batch
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="batch-cart">
          <div className="card">
            <div className="card-header">
              <h3>
                <SendIcon />
                Batch to Send ({cart.length})
              </h3>
            </div>

            <div className="card-body">
              {cart.length === 0 ? (
                <div className="empty-cart">
                  <PackageIcon />
                  <p>No items in batch</p>
                </div>
              ) : (
                <div className="cart-items">
                  {cart.map((item) => (
                    <div key={`${item.product_id}-${item.source}`} className="cart-item">
                      <div className="cart-item-header">
                        <div>
                          <div className="cart-item-name">{item.name}</div>
                          <span className={`stock-source-badge stock-source-badge--${item.source}`}>
                            {item.source === 'baked' ? <FlameIcon /> : <ShoppingCartIcon />}
                            {item.source}
                          </span>
                        </div>
                      </div>

                      <div className="cart-item-actions">
                        <button
                          className="btn btn-sm btn-secondary btn-touch-sm"
                          onClick={() =>
                            updateCartQuantity(item.product_id, item.source, -1)
                          }
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          <MinusIcon />
                        </button>
                        <span className="cart-item-qty">{item.quantity}</span>
                        <button
                          className="btn btn-sm btn-secondary btn-touch-sm"
                          onClick={() =>
                            updateCartQuantity(item.product_id, item.source, 1)
                          }
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          <PlusIcon />
                        </button>
                        <button
                          className="btn btn-sm btn-danger btn-touch-sm"
                          onClick={() => removeFromCart(item.product_id, item.source)}
                          aria-label={`Remove ${item.name} from batch`}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  <div className="cart-summary">
                    <span>Total Items</span>
                    <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="card-footer">
              <button
                className="btn btn-primary btn-lg btn-touch"
                onClick={handleSendBatch}
                disabled={loading || cart.length === 0}
                style={{ width: '100%' }}
                aria-busy={loading}
              >
                <SendIcon />
                {loading ? 'Sending...' : 'Send Batch'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
