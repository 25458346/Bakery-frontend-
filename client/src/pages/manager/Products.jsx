import { useState, useEffect, useContext } from 'react';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';
import TypeBadge from '../../components/ui/TypeBadge';
import StatusPill from '../../components/ui/StatusPill';
import './Manager.css';

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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

function CategoryIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M3 7l9-4 9 4-9 4-9-4z" />
      <path d="M3 17l9 4 9-4" />
      <path d="M3 12l9 4 9-4" />
    </svg>
  );
}

function StockIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
      <path d="M12 7v15" />
    </svg>
  );
}

export default function ManagerProducts() {
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsRes, inventoryRes, categoriesRes] = await Promise.all([
        api.get('/products'),
        api.get('/inventory'),
        api.get('/categories')
      ]);
      setProducts(productsRes.data || []);
      setInventory(inventoryRes.data || []);
      setCategories(categoriesRes.data || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStock = (productId) => {
    const item = inventory.find(i => Number(i.product_id) === Number(productId));
    return item ? Number(item.quantity) : 0;
  };

  const getCategoryName = (categoryId) => {
    const match = categories.find((cat) => String(cat.id) === String(categoryId));
    return match?.name || 'Uncategorized';
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || 
      String(product.category_id) === String(selectedCategory);
    const isBaked = product.source === 'baked';
    return matchesSearch && matchesCategory && isBaked;
  });

  const stats = {
    total: products.length,
    inStock: products.filter(p => getStock(p.id) > 10).length,
    lowStock: products.filter(p => {
      const qty = getStock(p.id);
      return qty > 0 && qty <= 10;
    }).length,
    outOfStock: products.filter(p => getStock(p.id) === 0).length,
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
            <h1 className="manager-greeting">Products</h1>
            <p className="manager-subtitle">View all products and current stock levels</p>
          </div>
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <PackageIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.total}</h3>
            <p>Total Products</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <StockIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.inStock}</h3>
            <p>In Stock</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(233, 196, 106, 0.15)', color: 'var(--color-warning)' }}>
            <StockIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.lowStock}</h3>
            <p>Low Stock</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(231, 111, 81, 0.15)', color: 'var(--color-danger)' }}>
            <StockIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.outOfStock}</h3>
            <p>Out of Stock</p>
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <SearchIcon />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <select
          className="filter-select"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map(cat => (
            <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
          ))}
        </select>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Current Stock</th>
              <th>Status</th>
              <th>Unit</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => {
              const stock = getStock(product.id);
              return (
                <tr key={product.id}>
                  <td>
                    <div className="product-name-cell">{product.name}</div>
                  </td>
                  <td>
                    <TypeBadge label={getCategoryName(product.category_id)} size="sm" />
                  </td>
                  <td>{formatETB(product.price)}</td>
                  <td>
                    <span className={stock === 0 ? 'text-danger' : stock <= 10 ? 'text-warning' : 'text-success'}>
                      {stock}
                    </span>
                  </td>
                  <td>
                    <StatusPill 
                      label={stock === 0 ? 'Out of Stock' : stock <= 10 ? 'Low Stock' : 'In Stock'}
                      state={stock === 0 ? 'danger' : stock <= 10 ? 'warning' : 'success'}
                      size="sm"
                    />
                  </td>
                  <td>{product.unit}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
