import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { flushQueue, listQueuedOperations, listSyncHistory, getQueueSize } from '../../utils/offlineQueue';
import { Wifi, WifiOff, Clock, RefreshCw, CheckCircle, XCircle, AlertTriangle, CloudLightning, History, List } from 'lucide-react';
import './SyncQueue.css';

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

function SyncStatusBadge({ status }) {
  const config = {
    queued: { icon: Clock, label: 'Queued', class: 'badge-warning' },
    synced: { icon: CheckCircle, label: 'Synced', class: 'badge-success' },
    conflict: { icon: XCircle, label: 'Conflict', class: 'badge-danger' },
    retrying: { icon: RefreshCw, label: 'Retrying', class: 'badge-info' },
    offline: { icon: CloudLightning, label: 'Offline', class: 'badge-warning' },
    failed: { icon: AlertTriangle, label: 'Failed', class: 'badge-danger' },
  };
  
  const { icon: Icon, label, class: badgeClass } = config[status] || config.queued;
  
  return (
    <span className={`badge ${badgeClass}`}>
      <Icon size={12} />
      {label}
    </span>
  );
}

function OperationTypeBadge({ method, url }) {
  const isSale = url?.includes('/sales');
  const isInventory = url?.includes('/inventory');
  
  return (
    <div className="operation-type">
      <span className={`method-badge method-badge--${method?.toLowerCase()}`}>
        {method?.toUpperCase()}
      </span>
      {isSale && <span className="type-label">Sale</span>}
      {isInventory && <span className="type-label">Inventory</span>}
    </div>
  );
}

export default function SyncQueuePage() {
  const [queued, setQueued] = useState([]);
  const [history, setHistory] = useState([]);
  const [pendingSales, setPendingSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const [lastSync, setLastSync] = useState(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const [q, h, p, count] = await Promise.all([
        listQueuedOperations(),
        listSyncHistory(200),
        api.get('/sales/pending').catch(() => ({ data: [] })),
        getQueueSize()
      ]);
      setQueued(q);
      setHistory(h);
      setPendingSales(p.data || []);
      setLastSync(new Date());
    } catch (err) {
      console.error('Failed to refresh sync data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await flushQueue(api);
      await refresh();
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setSyncing(false);
    }
  };

  const handleMarkSynced = async (saleId) => {
    try {
      await api.put(`/sales/${saleId}/sync`);
      await refresh();
    } catch (err) {
      console.error('Failed to mark as synced:', err);
    }
  };

  const handleMarkFailed = async (saleId) => {
    const reason = prompt('Enter reason for marking as failed:');
    if (!reason) return;
    try {
      await api.put(`/sales/${saleId}/mark-failed`, { reason });
      await refresh();
    } catch (err) {
      console.error('Failed to mark as failed:', err);
    }
  };

  const totalPending = queued.length + pendingSales.length;

  if (loading) {
    return <div className="loading-container"><div className="spinner"></div></div>;
  }

  return (
    <div className="sync-queue-page">
      <div className="page-header">
        <div>
          <h2>Offline Sync Center</h2>
          {lastSync && (
            <p className="last-sync-text">
              Last updated: {lastSync.toLocaleTimeString()}
            </p>
          )}
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleSyncNow}
          disabled={syncing || totalPending === 0}
        >
          {syncing ? (
            <>
              <RefreshCw size={16} className="spin" />
              Syncing...
            </>
          ) : (
            <>
              <RefreshCw size={16} />
              Sync Now ({totalPending})
            </>
          )}
        </button>
      </div>

      <div className="sync-stats">
        <div className="sync-stat-card sync-stat-card--queued">
          <div className="sync-stat-icon">
            <CloudLightning size={24} />
          </div>
          <div className="sync-stat-content">
            <h3>{queued.length}</h3>
            <p>Queued Operations</p>
          </div>
        </div>
        
        <div className="sync-stat-card sync-stat-card--pending">
          <div className="sync-stat-icon">
            <Clock size={24} />
          </div>
          <div className="sync-stat-content">
            <h3>{pendingSales.length}</h3>
            <p>Pending Sales</p>
          </div>
        </div>
        
        <div className="sync-stat-card sync-stat-card--history">
          <div className="sync-stat-icon">
            <History size={24} />
          </div>
          <div className="sync-stat-content">
            <h3>{history.filter(h => h.status === 'synced').length}</h3>
            <p>Recently Synced</p>
          </div>
        </div>
      </div>

      <div className="sync-tabs">
        <button 
          className={`sync-tab ${activeTab === 'pending' ? 'sync-tab--active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          <List size={16} />
          Pending ({totalPending})
        </button>
        <button 
          className={`sync-tab ${activeTab === 'history' ? 'sync-tab--active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={16} />
          History
        </button>
      </div>

      {activeTab === 'pending' && (
        <div className="sync-content">
          {pendingSales.length > 0 && (
            <div className="card mb-4">
              <div className="card-header">
                <h3>
                  <Clock size={18} />
                  Pending Sales from Offline ({pendingSales.length})
                </h3>
              </div>
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Receipt</th>
                        <th>Date</th>
                        <th>Cashier</th>
                        <th>Amount</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingSales.map((sale) => (
                        <tr key={sale.id}>
                          <td>
                            <strong>{sale.receipt_number}</strong>
                          </td>
                          <td>{new Date(sale.sale_date).toLocaleString()}</td>
                          <td>{sale.cashier_name}</td>
                          <td><strong>{formatETB(sale.total_amount)}</strong></td>
                          <td className="text-capitalize">{sale.payment_method}</td>
                          <td>
                            <SyncStatusBadge status={sale.sync_status} />
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button 
                                className="btn btn-sm btn-success"
                                onClick={() => handleMarkSynced(sale.id)}
                                title="Mark as Synced"
                              >
                                <CheckCircle size={14} />
                              </button>
                              <button 
                                className="btn btn-sm btn-danger"
                                onClick={() => handleMarkFailed(sale.id)}
                                title="Mark as Failed"
                              >
                                <XCircle size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <h3>
                <CloudLightning size={18} />
                Queued Operations ({queued.length})
              </h3>
            </div>
            <div className="card-body">
              {queued.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle size={48} className="text-success" />
                  <p>All operations synced!</p>
                </div>
              ) : (
                <ul className="queued-list">
                  {queued.map((op) => (
                    <li key={op.id} className="queued-item">
                      <div className="queued-item-header">
                        <OperationTypeBadge method={op.method} url={op.url} />
                        <span className="queued-retries">
                          {op.retries > 0 && `${op.retries} retries`}
                        </span>
                      </div>
                      <div className="queued-item-meta">
                        <span className="queued-id">{op.id}</span>
                        <span className="queued-time">
                          {new Date(op.created_at).toLocaleString()}
                        </span>
                      </div>
                      {op.last_error && (
                        <div className="queued-error">
                          {op.last_error}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="card">
          <div className="card-header">
            <h3>Sync History</h3>
          </div>
          <div className="card-body">
            {history.length === 0 ? (
              <p className="text-muted">No sync history yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Status</th>
                      <th>Operation</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td>{new Date(item.created_at).toLocaleString()}</td>
                        <td><SyncStatusBadge status={item.status} /></td>
                        <td>{item.operation_id?.slice(0, 20)}...</td>
                        <td>{item.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
