import { useState, useEffect, useMemo } from 'react';
import api from '../../api/axios';
import { Eye, DollarSign, CreditCard, Calendar, Filter } from 'lucide-react';

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function SalesPage() {
  const [sales, setSales] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState(null);
  const [saleDetailsLoading, setSaleDetailsLoading] = useState(false);
  const [saleDetailsError, setSaleDetailsError] = useState('');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    paymentMethod: '',
    cashierId: '',
    syncStatus: ''
  });
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);
  const [voidError, setVoidError] = useState('');
  const [voidSuccess, setVoidSuccess] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!selectedSale || selectedSale.status === 'voided') {
      setTimeRemaining(null);
      return;
    }

    const calculateTimeRemaining = () => {
      const saleTime = new Date(selectedSale.sale_date).getTime();
      const now = Date.now();
      const elapsed = now - saleTime;
      const limitMinutes = 20;
      const limitMs = limitMinutes * 60 * 1000;
      const remaining = limitMs - elapsed;
      return remaining > 0 ? remaining : 0;
    };

    setTimeRemaining(calculateTimeRemaining());
    const interval = setInterval(() => {
      setTimeRemaining(calculateTimeRemaining());
    }, 1000);

    return () => clearInterval(interval);
  }, [selectedSale]);

  const fetchData = async () => {
    try {
      const [salesRes, usersRes] = await Promise.all([
        api.get('/sales'),
        api.get('/admin/users').catch(() => ({ data: [] }))
      ]);
      setSales(salesRes.data);
      setUsers(usersRes.data || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const openSaleDetails = async (saleSummary) => {
    setSelectedSale(saleSummary);
    setSaleDetailsError('');
    setVoidError('');
    setVoidSuccess(false);
    setVoidReason('');
    setSaleDetailsLoading(true);

    try {
      const response = await api.get(`/sales/${saleSummary.id}`);
      setSelectedSale(response.data);
    } catch (err) {
      setSaleDetailsError(err.response?.data?.error || 'Failed to load sale details');
    } finally {
      setSaleDetailsLoading(false);
    }
  };

  const handleVoidSale = async () => {
    if (!voidReason.trim() || voidReason.trim().length < 5) {
      setVoidError('Please provide a reason (at least 5 characters)');
      return;
    }

    setVoiding(true);
    setVoidError('');

    try {
      const response = await api.patch(`/sales/${selectedSale.id}/void`, { reason: voidReason });
      setSelectedSale(response.data.sale);
      setVoidSuccess(true);
      setSales(sales.map(s => s.id === selectedSale.id ? { ...s, status: 'voided' } : s));
    } catch (err) {
      setVoidError(err.response?.data?.error || 'Failed to void sale');
    } finally {
      setVoiding(false);
    }
  };

  const formatTimeRemaining = (ms) => {
    if (ms <= 0) return '0:00';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const filteredSales = useMemo(() => {
    return sales.filter(sale => {
      if (filters.startDate && new Date(sale.sale_date) < new Date(filters.startDate)) return false;
      if (filters.endDate && new Date(sale.sale_date) > new Date(filters.endDate)) return false;
      if (filters.paymentMethod && sale.payment_method !== filters.paymentMethod) return false;
      if (filters.cashierId && sale.cashier_id !== parseInt(filters.cashierId)) return false;
      if (filters.syncStatus && sale.sync_status !== filters.syncStatus) return false;
      return true;
    });
  }, [sales, filters]);

  const stats = useMemo(() => {
    const total = filteredSales.reduce((sum, sale) => sum + parseFloat(sale.total_amount || 0), 0);
    const count = filteredSales.length;
    const avg = count > 0 ? total / count : 0;
    const cashTotal = filteredSales.filter(s => s.payment_method === 'cash').reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0);
    const mobileTotal = filteredSales.filter(s => s.payment_method === 'mobile').reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0);
    const offlineCount = filteredSales.filter(s => s.sync_status === 'offline' || s.sync_status === 'failed').length;
    const offlineTotal = filteredSales.filter(s => s.sync_status === 'offline' || s.sync_status === 'failed').reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0);
    return { total, count, avg, cashTotal, mobileTotal, offlineCount, offlineTotal };
  }, [filteredSales]);

  const clearFilters = () => {
    setFilters({ startDate: '', endDate: '', paymentMethod: '', cashierId: '', syncStatus: '' });
  };

  const hasFilters = filters.startDate || filters.endDate || filters.paymentMethod || filters.cashierId || filters.syncStatus;

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="sales-page">
      <div className="page-header">
        <h2>Sales Records</h2>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-control"
                value={filters.startDate}
                onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-control"
                value={filters.endDate}
                onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Payment</label>
              <select
                className="form-select"
                value={filters.paymentMethod}
                onChange={(e) => setFilters({...filters, paymentMethod: e.target.value})}
              >
                <option value="">All</option>
                <option value="cash">Cash</option>
                <option value="mobile">Mobile</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Cashier</label>
              <select
                className="form-select"
                value={filters.cashierId}
                onChange={(e) => setFilters({...filters, cashierId: e.target.value})}
              >
                <option value="">All Cashiers</option>
                {users.filter(u => u.role === 'cashier').map(user => (
                  <option key={user.id} value={user.id}>{user.username}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.syncStatus}
                onChange={(e) => setFilters({...filters, syncStatus: e.target.value})}
              >
                <option value="">All</option>
                <option value="online">Online</option>
                <option value="offline">Pending Sync</option>
                <option value="synced">Synced</option>
                <option value="failed">Failed</option>
              </select>
            </div>
            <div className="col-md-1">
              {hasFilters && (
                <button className="btn btn-outline-secondary w-100" onClick={clearFilters}>
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="stats-grid mb-4">
        <div className="stat-card card bg-light">
          <div className="stat-icon bg-success text-white">
            <DollarSign size={24} />
          </div>
          <div className="stat-content">
            <h3>{formatETB(stats.total)}</h3>
            <p>Total Sales</p>
          </div>
        </div>

        <div className="stat-card card bg-light">
          <div className="stat-icon bg-primary text-white">
            <CreditCard size={24} />
          </div>
          <div className="stat-content">
            <h3>{stats.count}</h3>
            <p>Transactions</p>
          </div>
        </div>

        <div className="stat-card card bg-light">
          <div className="stat-icon bg-info text-white">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <h3>{formatETB(stats.avg)}</h3>
            <p>Avg. Transaction</p>
          </div>
        </div>

        <div className="stat-card card bg-light">
          <div className="stat-icon bg-warning text-white" style={{ background: '#3D6B4F' }}>
            <DollarSign size={24} />
          </div>
          <div className="stat-content">
            <h3>{formatETB(stats.cashTotal)}</h3>
            <p>Cash</p>
          </div>
        </div>

        <div className="stat-card card bg-light">
          <div className="stat-icon bg-warning text-white" style={{ background: '#F4A261' }}>
            <DollarSign size={24} />
          </div>
          <div className="stat-content">
            <h3>{formatETB(stats.mobileTotal)}</h3>
            <p>Mobile</p>
          </div>
        </div>

        {stats.offlineCount > 0 && (
          <div className="stat-card card" style={{ border: '2px solid #F59E0B' }}>
            <div className="stat-icon bg-warning text-white" style={{ background: '#F59E0B' }}>
              <Calendar size={24} />
            </div>
            <div className="stat-content">
              <h3>{stats.offlineCount}</h3>
              <p>Pending Sync ({formatETB(stats.offlineTotal)})</p>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Date & Time</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Order Type</th>
                  <th>Cashier</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-4">
                      No sales found
                    </td>
                  </tr>
                ) : (
                  filteredSales.map(sale => (
                    <tr key={sale.id}>
                      <td>{sale.receipt_number}</td>
                      <td>{new Date(sale.sale_date).toLocaleString()}</td>
                      <td><strong>{formatETB(sale.total_amount)}</strong></td>
                      <td>
                        <span className={`badge ${sale.payment_method === 'cash' ? 'badge-success' : 'badge-warning'}`}>
                          {sale.payment_method}
                        </span>
                      </td>
                      <td>{sale.order_type || 'Dine-in'}</td>
                      <td>{sale.cashier_name || sale.cashier_id}</td>
                      <td>
                        {sale.status === 'voided' ? (
                          <span className="badge bg-danger">Voided</span>
                        ) : (
                          <span className={`sync-status-badge sync-status-badge--${sale.sync_status || 'online'}`}>
                            {sale.sync_status === 'offline' && '⏳ '}
                            {sale.sync_status === 'synced' && '✓ '}
                            {sale.sync_status === 'failed' && '⚠ '}
                            {sale.sync_status === 'online' ? 'Online' : sale.sync_status === 'offline' ? 'Pending Sync' : sale.sync_status === 'synced' ? 'Synced' : sale.sync_status === 'failed' ? 'Failed' : sale.sync_status}
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => openSaleDetails(sale)}
                        >
                          <Eye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedSale && (
        <div className="modal-overlay" onClick={() => setSelectedSale(null)}>
          <div className="modal-content modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Sale Details - {selectedSale.receipt_number}</h3>
              <button className="close-btn" onClick={() => setSelectedSale(null)}>x</button>
            </div>
            <div className="modal-body">
              {saleDetailsLoading && (
                <div className="loading-container">
                  <div className="spinner"></div>
                </div>
              )}

              {saleDetailsError && <div className="alert alert-danger mb-3">{saleDetailsError}</div>}

              {!saleDetailsLoading && (
                <>
                  <div className="row">
                    <div className="col-md-6">
                      <h5>Transaction Info</h5>
                      <p><strong>Date & Time:</strong> {new Date(selectedSale.sale_date).toLocaleString()}</p>
                      <p><strong>Amount:</strong> {formatETB(selectedSale.total_amount)}</p>
                      <p><strong>Payment:</strong> {selectedSale.payment_method}</p>
                      <p><strong>Order Type:</strong> {selectedSale.order_type || 'Dine-in'}</p>
                    </div>
                    <div className="col-md-6">
                      <h5>Staff</h5>
                      <p><strong>Cashier:</strong> {selectedSale.cashier_name || selectedSale.cashier_id}</p>
                      {selectedSale.customer_note && (
                        <p><strong>Note:</strong> {selectedSale.customer_note}</p>
                      )}
                    </div>
                  </div>

                  {selectedSale.status === 'voided' ? (
                    <div className="alert alert-danger mt-3">
                      <h5>This sale has been voided</h5>
                      <p><strong>Voided by:</strong> {selectedSale.voided_by}</p>
                      <p><strong>Voided at:</strong> {selectedSale.voided_at ? new Date(selectedSale.voided_at).toLocaleString() : 'N/A'}</p>
                      <p><strong>Reason:</strong> {selectedSale.void_reason}</p>
                    </div>
                  ) : (
                    <>
                      {timeRemaining !== null && timeRemaining > 0 && (
                        <div className="alert alert-warning mt-3">
                          <strong>Time remaining to void:</strong> {formatTimeRemaining(timeRemaining)}
                        </div>
                      )}
                      {timeRemaining !== null && timeRemaining <= 0 && (
                        <div className="alert alert-secondary mt-3">
                          Void time limit has expired. Contact admin to void this sale.
                        </div>
                      )}
                    </>
                  )}

                  <div className="mt-3">
                    <h5>Items Sold</h5>
                    <div className="table-responsive">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Qty</th>
                            <th>Price</th>
                            <th>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(selectedSale.items || []).map((item, idx) => (
                            <tr key={idx}>
                              <td>{item.product_name}</td>
                              <td><span className="badge badge-secondary">{item.category_name || '-'}</span></td>
                              <td>{item.quantity}</td>
                              <td>{formatETB(item.unit_price)}</td>
                              <td><strong>{formatETB(item.subtotal)}</strong></td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr>
                            <td colSpan="4" className="text-end"><strong>Total:</strong></td>
                            <td><strong>{formatETB(selectedSale.total_amount)}</strong></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {selectedSale.status !== 'voided' && (
                    <div className="mt-3 p-3 bg-light rounded">
                      <h5>Void Sale</h5>
                      <p className="text-muted small">Voiding this sale will restore inventory and reverse the transaction.</p>
                      {voidSuccess ? (
                        <div className="alert alert-success">Sale has been voided successfully!</div>
                      ) : (
                        <>
                          <div className="mb-3">
                            <label className="form-label">Reason for voiding (required)</label>
                            <textarea
                              className="form-control"
                              rows="2"
                              value={voidReason}
                              onChange={(e) => setVoidReason(e.target.value)}
                              placeholder="Enter reason (min 5 characters)"
                            />
                          </div>
                          {voidError && <div className="alert alert-danger">{voidError}</div>}
                          <button
                            className="btn btn-danger"
                            onClick={handleVoidSale}
                            disabled={voiding || voidReason.trim().length < 5 || timeRemaining <= 0}
                          >
                            {voiding ? 'Voiding...' : 'Void Sale'}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedSale(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
