import { useState, useEffect, useMemo } from 'react';
import api from '../../api/axios';
import { 
  Search, Package, PackageCheck, 
  PackageX, AlertTriangle, Flame, ShoppingCart, Clock 
} from 'lucide-react';
import StatusPill from '../../components/ui/StatusPill';

const stockIcons = {
  inStock: PackageCheck,
  lowStock: AlertTriangle,
  critical: AlertTriangle,
  outOfStock: PackageX,
};

function getStockProgressState(quantity, maxStock = 20) {
  const qty = parseInt(quantity, 10) || 0;
  if (qty === 0) return { level: 'danger', percent: 0 };
  if (qty <= 4) return { level: 'danger', percent: Math.min(100, (qty / maxStock) * 100) };
  if (qty <= 10) return { level: 'warning', percent: Math.min(100, (qty / maxStock) * 100) };
  return { level: 'success', percent: Math.min(100, (qty / maxStock) * 100) };
}

function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function formatFreshness(dateString, source) {
  if (source !== 'baked') return null;
  const hours = Math.floor((new Date() - new Date(dateString)) / 3600000);
  if (hours < 1) return 'Fresh just now';
  if (hours < 4) return `Fresh (${hours}h ago)`;
  if (hours < 12) return `Baked ${hours}h ago`;
  return null;
}

export default function AdminInventory() {
  const [inventory, setInventory] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSource, setFilterSource] = useState('all');
  const [filterCategory, setFilterCategory] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [inventoryRes, productsRes, categoriesRes] = await Promise.all([
        api.get('/inventory'),
        api.get('/products'),
        api.get('/categories')
      ]);
      
      setInventory(inventoryRes.data);
      setProducts(productsRes.data);
      setCategories(categoriesRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const product = products.find(p => p.id === item.product_id);
      const productName = product?.name || '';
      const matchesSearch = productName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSource = filterSource === 'all' || item.source === filterSource;
      const matchesCategory = !filterCategory || String(product?.category_id) === String(filterCategory);
      return matchesSearch && matchesSource && matchesCategory;
    });
  }, [inventory, products, searchQuery, filterSource, filterCategory]);

  const stats = useMemo(() => {
    const total = inventory.reduce((sum, item) => sum + parseInt(item.quantity || 0), 0);
    const inStock = inventory.filter(item => parseInt(item.quantity) > 10).length;
    const lowStock = inventory.filter(item => {
      const qty = parseInt(item.quantity);
      return qty > 0 && qty <= 10;
    }).length;
    const outOfStock = inventory.filter(item => parseInt(item.quantity) === 0).length;
    return { total, inStock, lowStock, outOfStock };
  }, [inventory]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner" aria-label="Loading inventory data"></div>
      </div>
    );
  }

  const renderTableRow = (item) => {
    const product = products.find(p => p.id === item.product_id);
    const unit = product?.unit || 'units';
    const maxStock = product?.max_stock || 20;
    const stockState = getStockProgressState(item.quantity, maxStock);
    const StockIcon = stockIcons[stockState.level === 'success' ? 'inStock' : stockState.level === 'warning' ? 'lowStock' : parseInt(item.quantity) === 0 ? 'outOfStock' : 'critical'];
    const isOutOfStock = parseInt(item.quantity) === 0;
    const freshness = formatFreshness(item.last_updated, item.source);

    return (
      <tr key={item.id} className={isOutOfStock ? 'inventory-row--out-of-stock' : ''}>
        <td>{item.id}</td>
        <td>
          <strong>{product?.name || item.product_id}</strong>
          <span className="stock-unit-label">{unit}</span>
        </td>
        <td>
          <div className="stock-progress">
            <div className="stock-progress-bar" role="progressbar" aria-valuenow={stockState.percent} aria-valuemin="0" aria-valuemax="100" aria-label={`Stock: ${item.quantity} ${unit}`}>
              <div 
                className={`stock-progress-fill stock-progress-fill--${stockState.level}`}
                style={{ width: `${stockState.percent}%` }}
              ></div>
            </div>
            <span className="stock-quantity">{item.quantity}</span>
            <StatusPill stock={parseInt(item.quantity)} size="sm" icon={StockIcon} />
          </div>
        </td>
        <td>
          <span className="relative-time" title={new Date(item.last_updated).toLocaleString()}>
            <Clock size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
            {formatRelativeTime(item.last_updated)}
          </span>
          {freshness && (
            <div className="stock-freshness">
              <Flame size={10} /> {freshness}
            </div>
          )}
        </td>
        <td>
          <span className={`stock-source-badge stock-source-badge--${item.source}`}>
            {item.source === 'baked' ? <Flame size={10} /> : <ShoppingCart size={10} />}
            {item.source}
          </span>
        </td>
      </tr>
    );
  };

  const renderMobileCard = (item) => {
    const product = products.find(p => p.id === item.product_id);
    const unit = product?.unit || 'units';
    const maxStock = product?.max_stock || 20;
    const stockState = getStockProgressState(item.quantity, maxStock);
    const StockIcon = stockIcons[stockState.level === 'success' ? 'inStock' : stockState.level === 'warning' ? 'lowStock' : parseInt(item.quantity) === 0 ? 'outOfStock' : 'critical'];
    const isOutOfStock = parseInt(item.quantity) === 0;
    const freshness = formatFreshness(item.last_updated, item.source);

    return (
      <div key={item.id} className={`inventory-card ${isOutOfStock ? 'inventory-card--out-of-stock' : ''}`}>
        <div className="inventory-card-header">
          <div>
            <div className="inventory-card-title">
              {product?.name || item.product_id}
            </div>
            <div className="inventory-card-meta">
              <span className="stock-unit-label">{unit}</span>
            </div>
          </div>
          <StatusPill stock={parseInt(item.quantity)} size="sm" icon={StockIcon} />
        </div>
        <div className="inventory-card-stock">
          <div className="stock-progress-bar" style={{ flex: 1 }} role="progressbar" aria-valuenow={stockState.percent} aria-valuemin="0" aria-valuemax="100">
            <div 
              className={`stock-progress-fill stock-progress-fill--${stockState.level}`}
              style={{ width: `${stockState.percent}%` }}
            ></div>
          </div>
          <span className="stock-quantity">{item.quantity} {unit}</span>
        </div>
        {freshness && (
          <div className="stock-freshness">
            <Flame size={12} /> {freshness}
          </div>
        )}
        <div className="relative-time">
          <Clock size={12} /> Updated {formatRelativeTime(item.last_updated)}
        </div>
        <span className={`stock-source-badge stock-source-badge--${item.source}`}>
          {item.source === 'baked' ? <Flame size={10} /> : <ShoppingCart size={10} />}
          {item.source}
        </span>
      </div>
    );
  };

  return (
    <div className="inventory-page">
      <div className="page-header">
        <h2>Inventory Analytics</h2>
        <span className="text-muted">Track and analyze stock levels across all locations</span>
      </div>

      <div className="stats-grid mb-4">
        <div className="stat-card card" role="region" aria-label="Total inventory items">
          <div className="stat-icon" style={{ background: 'var(--color-brand)', color: 'white' }}>
            <Package size={24} />
          </div>
          <div className="stat-content">
            <h3>{stats.total}</h3>
            <p>Total Units</p>
          </div>
        </div>
        
        <div className="stat-card card" role="region" aria-label="Items in stock">
          <div className="stat-icon" style={{ background: 'var(--color-success)', color: 'white' }}>
            <PackageCheck size={24} />
          </div>
          <div className="stat-content">
            <h3>{stats.inStock}</h3>
            <p>Products In Stock</p>
          </div>
        </div>
        
        <div className="stat-card card" role="region" aria-label="Low stock items">
          <div className="stat-icon" style={{ background: 'var(--color-warning)', color: 'white' }}>
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <h3>{stats.lowStock}</h3>
            <p>Low Stock</p>
          </div>
        </div>

        <div className="stat-card card" role="region" aria-label="Out of stock items">
          <div className="stat-icon" style={{ background: 'var(--color-danger)', color: 'white' }}>
            <PackageX size={24} />
          </div>
          <div className="stat-content">
            <h3>{stats.outOfStock}</h3>
            <p>Out of Stock</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="inventory-table-header">
            <div className="inventory-search" role="search">
              <Search size={16} className="inventory-search-icon" aria-hidden="true" />
              <input
                type="search"
                className="inventory-search-input"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search inventory by product name"
              />
            </div>
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto', minWidth: '150px' }}
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <div className="filter-buttons" role="group" aria-label="Filter by source">
              <button
                className={`btn btn-sm ${filterSource === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilterSource('all')}
                aria-pressed={filterSource === 'all'}
              >
                All
              </button>
              <button
                className={`btn btn-sm ${filterSource === 'baked' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilterSource('baked')}
                aria-pressed={filterSource === 'baked'}
              >
                <Flame size={14} /> Baked
              </button>
              <button
                className={`btn btn-sm ${filterSource === 'purchased' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilterSource('purchased')}
                aria-pressed={filterSource === 'purchased'}
              >
                <ShoppingCart size={14} /> Purchased
              </button>
            </div>
          </div>

          {filteredInventory.length === 0 ? (
            <div className="inventory-empty-state">
              <Package size={48} />
              <p>{searchQuery || filterSource !== 'all' || filterCategory ? 'No items match your filters' : 'No inventory items yet'}</p>
            </div>
          ) : (
            <>
              <div className="table-responsive inventory-table-view">
                <table className="table" role="grid">
                  <thead>
                    <tr>
                      <th scope="col">ID</th>
                      <th scope="col">Product</th>
                      <th scope="col">Stock Level</th>
                      <th scope="col">Last Updated</th>
                      <th scope="col">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInventory.map(renderTableRow)}
                  </tbody>
                </table>
              </div>
              <div className="inventory-card-view">
                {filteredInventory.map(renderMobileCard)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
