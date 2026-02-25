import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Search, Receipt } from 'lucide-react';

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function CashierHistory() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState(null);
  const [saleDetailsLoading, setSaleDetailsLoading] = useState(false);
  const [saleDetailsError, setSaleDetailsError] = useState('');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    searchTerm: ''
  });
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);
  const [voidError, setVoidError] = useState('');
  const [voidSuccess, setVoidSuccess] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(null);

  useEffect(() => {
    fetchSales();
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

  const fetchSales = async () => {
    try {
      const response = await api.get('/sales');
      setSales(response.data);
    } catch (err) {
      console.error('Failed to fetch sales:', err);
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

  const filteredSales = sales.filter(sale => {
    if (filters.startDate && new Date(sale.sale_date) < new Date(filters.startDate)) return false;
    if (filters.endDate && new Date(sale.sale_date) > new Date(filters.endDate)) return false;
    if (filters.searchTerm &&
        !sale.receipt_number.toLowerCase().includes(filters.searchTerm.toLowerCase()) &&
        !sale.total_amount.toString().includes(filters.searchTerm)) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="sales-history-page">
      <div className="page-header">
        <h2>Sales History</h2>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-control"
                value={filters.startDate}
                onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-control"
                value={filters.endDate}
                onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Search</label>
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Receipt # or Amount"
                  value={filters.searchTerm}
                  onChange={(e) => setFilters({...filters, searchTerm: e.target.value})}
                />
                <span className="input-group-text"><Search size={16} /></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.map(sale => (
                  <tr key={sale.id}>
                    <td>{sale.receipt_number}</td>
                    <td>{new Date(sale.sale_date).toLocaleDateString()}</td>
                    <td>{new Date(sale.sale_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    <td>
                      <span className="fw-bold text-success">
                        {formatETB(sale.total_amount)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${sale.payment_method === 'cash' ? 'badge-success' : sale.payment_method === 'card' ? 'badge-primary' : 'badge-info'}`}>
                        {sale.payment_method}
                      </span>
                    </td>
                    <td>
                      {sale.status === 'voided' ? (
                        <span className="badge bg-danger">Voided</span>
                      ) : (
                        <span className="badge bg-success">Completed</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => openSaleDetails(sale)}
                      >
                        <Receipt size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedSale && (
        <div className="modal-overlay" onClick={() => setSelectedSale(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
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

                  <div className="row">
                    <div className="col-md-6">
                      <h5>Transaction Info</h5>
                      <p><strong>Date & Time:</strong> {new Date(selectedSale.sale_date).toLocaleString()}</p>
                      <p><strong>Amount:</strong> {formatETB(selectedSale.total_amount)}</p>
                      <p><strong>Payment Method:</strong> {selectedSale.payment_method}</p>
                    </div>
                    <div className="col-md-6">
                      <h5>Location & Staff</h5>
                      <p><strong>Branch:</strong> Main Branch</p>
                      <p><strong>Cashier:</strong> {selectedSale.cashier_name || selectedSale.cashier_id}</p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <h5>Items Sold</h5>
                    <div className="table-responsive">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Qty</th>
                            <th>Price</th>
                            <th>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(selectedSale.items || []).map((item, idx) => (
                            <tr key={idx}>
                              <td>{item.product_name}</td>
                              <td>{item.quantity}</td>
                              <td>{formatETB(item.unit_price)}</td>
                              <td>{formatETB(item.subtotal)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr>
                            <th colSpan="3">Total:</th>
                            <th>{formatETB(selectedSale.total_amount)}</th>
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
              <button className="btn btn-primary">Print Receipt</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
