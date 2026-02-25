import { useState, useEffect, useMemo } from 'react';
import api from '../../api/axios';
import TypeBadge from '../../components/ui/TypeBadge';
import StatusPill from '../../components/ui/StatusPill';
import './../manager/Manager.css';

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

// Inline SVG icons
const STROKE_ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.5',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <circle cx="7" cy="7" r="5" />
      <path d="M11 11l3 3" />
    </svg>
  );
}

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

function BatchIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M4 7l8-4 8 4-8 4-8-4z" />
      <path d="M4 17l8 4 8-4" />
      <path d="M4 12l8 4 8-4" />
    </svg>
  );
}

function TrendUpIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M14 7h7v7" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M1.5 8s2.5-5 6-5 6 5 6 5-2.5 5-6 5-6-5-6-5z" />
      <circle cx="7.5" cy="8" r="2" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M3 10.5v2.5h2.5l7.5-7.5-2.5-2.5-7.5 7.5z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS} strokeWidth="2">
      <path d="M4 4l8 8" />
      <path d="M12 4L4 12" />
    </svg>
  );
}

function FlameIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M7 2c0 2-2 3-2 5 0 1.5 1 2.5 2 3.5 1-1 2-2 2-3.5 0-2-2-3-2-5z" />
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
    </svg>
  );
}

export default function AdminBatchTracking() {
  const [batches, setBatches] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState('all');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [batchesRes, productsRes, categoriesRes, usersRes] = await Promise.all([
        api.get('/inventory/batches?limit=200'),
        api.get('/products'),
        api.get('/categories'),
        api.get('/users')
      ]);
      setBatches(batchesRes.data || []);
      setProducts(productsRes.data || []);
      setCategories(categoriesRes.data || []);
      setUsers(usersRes.data || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getProduct = (productId) => products.find(p => Number(p.id) === Number(productId));
  const getCategory = (categoryId) => categories.find(c => Number(c.id) === Number(categoryId));
  const getUser = (userId) => users.find(u => Number(u.id) === Number(userId));

  const filteredBatches = useMemo(() => {
    return batches.filter(batch => {
      const matchesSearch = searchQuery === '' || 
        batch.id.toString().includes(searchQuery) ||
        batch.items?.some(item => {
          const product = getProduct(item.product_id);
          return product?.name.toLowerCase().includes(searchQuery.toLowerCase());
        });
      
      let matchesDate = true;
      if (dateRange === 'today') {
        const today = new Date().toISOString().split('T')[0];
        matchesDate = batch.batch_date === today || batch.created_at?.startsWith(today);
      } else if (dateRange === 'week') {
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        matchesDate = new Date(batch.created_at) >= weekAgo;
      } else if (dateRange === 'month') {
        const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        matchesDate = new Date(batch.created_at) >= monthAgo;
      }
      
      return matchesSearch && matchesDate;
    });
  }, [batches, searchQuery, dateRange, products]);

  const stats = useMemo(() => {
    const totalBatches = filteredBatches.length;
    const totalItems = filteredBatches.reduce((sum, batch) => sum + (batch.items?.length || 0), 0);
    const totalBaked = filteredBatches.reduce((sum, batch) => 
      sum + (batch.items?.filter(i => i.source === 'baked').reduce((s, i) => s + i.quantity, 0) || 0), 0);
    const totalPurchased = filteredBatches.reduce((sum, batch) => 
      sum + (batch.items?.filter(i => i.source === 'purchased').reduce((s, i) => s + i.quantity, 0) || 0), 0);
    
    return { totalBatches, totalItems, totalBaked, totalPurchased };
  }, [filteredBatches]);

  const productionByCategory = useMemo(() => {
    const categoryMap = {};
    filteredBatches.forEach(batch => {
      batch.items?.forEach(item => {
        const product = getProduct(item.product_id);
        if (product) {
          const catName = getCategory(product.category_id)?.name || 'Uncategorized';
          if (!categoryMap[catName]) {
            categoryMap[catName] = { baked: 0, purchased: 0, total: 0 };
          }
          categoryMap[catName][item.source] += item.quantity;
          categoryMap[catName].total += item.quantity;
        }
      });
    });
    return Object.entries(categoryMap).sort((a, b) => b[1].total - a[1].total);
  }, [filteredBatches, products, categories]);

  const handleViewDetails = async (batch) => {
    try {
      const response = await api.get(`/inventory/batches/${batch.id}`);
      setSelectedBatch(response.data);
      setShowDetails(true);
    } catch (err) {
      console.error('Failed to fetch batch details:', err);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="manager-page">
      <header className="manager-header">
        <div className="manager-header-left">
          <div>
            <h1 className="manager-greeting">Batch Tracking</h1>
            <p className="manager-subtitle">Monitor all inventory batches sent by managers</p>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <BatchIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.totalBatches}</h3>
            <p>Total Batches</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <PackageIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.totalItems}</h3>
            <p>Total Items</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(244, 162, 97, 0.15)', color: 'var(--color-brand)' }}>
            <FlameIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.totalBaked}</h3>
            <p>Baked Items</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(42, 157, 143, 0.15)', color: 'var(--color-success)' }}>
            <ShoppingCartIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.totalPurchased}</h3>
            <p>Purchased Items</p>
          </div>
        </div>
      </div>

      {/* Production Intelligence */}
      <div className="card mb-4">
        <div className="card-header">
          <h3><TrendUpIcon /> Production Intelligence</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            {productionByCategory.slice(0, 5).map(([category, data]) => (
              <div key={category} style={{ 
                padding: '1rem', 
                background: 'rgba(244, 162, 97, 0.06)', 
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-card-border)'
              }}>
                <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '0.5rem' }}>
                  {category}
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-brand)' }}>
                  {data.total}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                  {data.baked} baked • {data.purchased} purchased
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-box">
          <SearchIcon />
          <input
            type="text"
            placeholder="Search by batch ID or product name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <select
          className="filter-select"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
        </select>
      </div>

      {/* Batches Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Batch ID</th>
              <th>Date</th>
              <th>Sent By</th>
              <th>Items Count</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredBatches.map((batch) => {
              const createdBy = getUser(batch.created_by);
              const itemsCount = batch.items?.length || 0;
              const totalQty = batch.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
              
              return (
                <tr key={batch.id}>
                  <td><strong>#{batch.id}</strong></td>
                  <td>{new Date(batch.created_at).toLocaleDateString()}</td>
                  <td>{createdBy?.username || 'Unknown'}</td>
                  <td>{itemsCount} items ({totalQty} units)</td>
                  <td>
                    <StatusPill 
                      label={batch.status || 'sent'} 
                      state={batch.status === 'received' ? 'success' : 'warning'}
                      size="sm"
                    />
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleViewDetails(batch)}
                      >
                        <EyeIcon /> View
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Batch Details Modal */}
      {showDetails && selectedBatch && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(45, 31, 20, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
          onClick={() => setShowDetails(false)}
        >
          <div
            style={{
              background: 'var(--color-card-bg)',
              borderRadius: 'var(--radius-lg)',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '80vh',
              overflow: 'auto',
              boxShadow: '0 24px 64px rgba(45, 31, 20, 0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--space-lg)',
                borderBottom: '1px solid var(--color-card-border)',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-ui)', fontSize: '1.125rem' }}>
                  Batch #{selectedBatch.id} Details
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                  Sent by {getUser(selectedBatch.created_by)?.username || 'Unknown'} on {new Date(selectedBatch.created_at).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setShowDetails(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-text-muted)',
                  padding: '0.25rem',
                }}
              >
                <CloseIcon />
              </button>
            </div>
            <div style={{ padding: 'var(--space-lg)' }}>
              {selectedBatch.notes && (
                <div style={{ 
                  padding: '0.75rem', 
                  background: 'rgba(244, 162, 97, 0.08)', 
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: 'var(--space-md)',
                  fontSize: '0.875rem'
                }}>
                  <strong>Notes:</strong> {selectedBatch.notes}
                </div>
              )}
              
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-card-border)' }}>
                    <th style={{ textAlign: 'left', padding: '0.75rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Product</th>
                    <th style={{ textAlign: 'left', padding: '0.75rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Category</th>
                    <th style={{ textAlign: 'center', padding: '0.75rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Qty</th>
                    <th style={{ textAlign: 'center', padding: '0.75rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedBatch.items?.map((item) => {
                    const product = getProduct(item.product_id);
                    const category = getCategory(product?.category_id);
                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                        <td style={{ padding: '0.75rem', fontWeight: 500 }}>
                          {product?.name || `Product #${item.product_id}`}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          {category && <TypeBadge label={category.name} size="sm" />}
                        </td>
                        <td style={{ padding: '0.75rem', textAlign: 'center', fontWeight: 600 }}>
                          {item.quantity}
                        </td>
                        <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                          <span style={{ 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            gap: '0.25rem',
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            background: item.source === 'baked' ? 'rgba(244, 162, 97, 0.15)' : 'rgba(42, 157, 143, 0.15)',
                            color: item.source === 'baked' ? 'var(--color-brand)' : 'var(--color-success)'
                          }}>
                            {item.source === 'baked' ? <FlameIcon /> : <ShoppingCartIcon />}
                            {item.source}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              <div style={{ 
                marginTop: 'var(--space-lg)', 
                padding: 'var(--space-md)',
                background: 'rgba(42, 157, 143, 0.06)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Total Units</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-success)' }}>
                  {selectedBatch.items?.reduce((sum, item) => sum + item.quantity, 0) || 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
