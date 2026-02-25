import { useState, useEffect, useContext } from 'react';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';
import TypeBadge from '../../components/ui/TypeBadge';
import StatusPill from '../../components/ui/StatusPill';
import RowActionMenu from '../../components/ui/RowActionMenu';
import './Products.css';

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function AddIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M8 3v10" />
      <path d="M3 8h10" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 9.7v1.8h1.8l5.5-5.5-1.8-1.8-5.5 5.5z" />
      <path d="M7.2 4.2L9 2.4a1.1 1.1 0 011.5 0l1 1a1.1 1.1 0 010 1.5L9.7 6.7" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.8 4.2h8.4" />
      <path d="M5.2 4.2V3.1a.8.8 0 01.8-.8h2a.8.8 0 01.8.8v1.1" />
      <path d="M4.1 4.2l.5 7.1a.8.8 0 00.8.7h3.2a.8.8 0 00.8-.7l.5-7.1" />
      <path d="M6.1 6.3v3.6" />
      <path d="M7.9 6.3v3.6" />
    </svg>
  );
}

export default function ProductsPage() {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';
  const canEdit = isAdmin;
  
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    price: '',
    cost: '',
    unit: 'piece',
    source: 'baked',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories')
      ]);
      setProducts(productsRes.data);
      setCategories(categoriesRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (err) {
      console.error('Failed to fetch products:', err);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryName = (categoryId) => {
    const match = categories.find((cat) => String(cat.id) === String(categoryId));
    return match?.name || 'Uncategorized';
  };

  const selectedCategoryName = formData.category_id ? getCategoryName(formData.category_id) : '';

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData({ name: '', category_id: '', price: '', cost: '', unit: 'piece', source: 'baked' });
    setShowForm(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category_id: String(product.category_id ?? ''),
      price: product.price,
      cost: product.cost || '',
      unit: product.unit,
      source: product.source || 'baked',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, formData);
      } else {
        await api.post('/products', formData);
      }
      await fetchProducts();
      setShowForm(false);
      setEditingProduct(null);
      setFormData({ name: '', category_id: '', price: '', cost: '', unit: 'piece' });
    } catch (err) {
      console.error('Failed to save product:', err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await api.delete(`/products/${id}`);
        await fetchProducts();
      } catch (err) {
        console.error('Failed to delete product:', err);
      }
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
    <div className="products-page products-layout">
      <div className="page-header products-header">
        <h2 className="products-title">Products Management</h2>
        {canEdit && (
          <button type="button" className="btn btn-primary products-add-btn" onClick={openCreateModal}>
            <AddIcon /> Add Product
          </button>
        )}
      </div>

      <div className="card products-card">
        <div className="card-body products-card-body">
          <div className="table-responsive products-table-wrap">
            <table className="table products-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Cost</th>
                  <th>Unit</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="products-row">
                    <td data-label="ID">{product.id}</td>
                    <td data-label="Name">{product.name}</td>
                    <td data-label="Category">
                      <TypeBadge label={getCategoryName(product.category_id)} size="sm" />
                    </td>
                    <td data-label="Type">
                      <span className={`badge ${product.source === 'purchased' ? 'bg-info' : 'bg-warning'}`}>
                        {product.source === 'purchased' ? 'Purchased' : 'Baked'}
                      </span>
                    </td>
                    <td data-label="Price">{formatETB(product.price)}</td>
                    <td data-label="Cost">{formatETB(product.cost || 0)}</td>
                    <td data-label="Unit">{product.unit}</td>
                    <td data-label="Status">
                      <StatusPill
                        label={product.is_active ? 'Active' : 'Inactive'}
                        state={product.is_active ? 'success' : 'danger'}
                        size="sm"
                      />
                    </td>
                    <td data-label="Actions" className="products-actions-cell">
                      {canEdit ? (
                        <RowActionMenu
                          items={[
                            {
                              id: `edit-${product.id}`,
                              label: 'Edit product',
                              icon: <EditIcon />,
                              onSelect: () => openEditModal(product),
                            },
                            {
                              id: `delete-${product.id}`,
                              label: product.is_active ? 'Deactivate product' : 'Delete product',
                              icon: <DeleteIcon />,
                              tone: 'danger',
                              onSelect: () => handleDelete(product.id),
                            },
                          ]}
                        />
                      ) : (
                        <span className="text-muted">View Only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content products-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>
              <button type="button" className="close-btn" onClick={() => setShowForm(false)} aria-label="Close">x</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-body">
              <div className="mb-3">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>

                <p className="products-category-hint">
                  Category taxonomy is managed centrally for consistent reporting.
                </p>
              </div>

              <div className="mb-3">
                <label className="form-label">Product Type *</label>
                <select
                  className="form-select"
                  value={formData.source}
                  onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                  required
                >
                  <option value="baked">Baked (Made in Bakery)</option>
                  <option value="purchased">Purchased (Resale Item)</option>
                </select>
                <p className="products-category-hint">
                  Baked items are made in bakery batches. Purchased items are bought for resale (e.g., milk, yogurt, chips).
                </p>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Cost</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Unit</label>
                <select
                  className="form-select"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                >
                  <option value="piece">Piece</option>
                  <option value="kg">Kilogram</option>
                  <option value="lb">Pound</option>
                  <option value="dozen">Dozen</option>
                </select>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingProduct ? 'Update' : 'Create'} Product</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
