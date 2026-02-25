import { useEffect, useState } from 'react';
import api from '../../api/axios';
import './Manager.css';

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

function ClockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <circle cx="7" cy="7" r="5.5" />
      <path d="M7 4v3l2 2" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <circle cx="7" cy="4.5" r="2.5" />
      <path d="M2 12.5c0-2.5 2.5-4 5-4s5 1.5 5 4" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M1.5 7s2-4 5.5-4 5.5 4 5.5 4-2 4-5.5 4S1.5 7 1.5 7z" />
      <circle cx="7" cy="7" r="2" />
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

export default function ManagerBatches() {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = async () => {
    try {
      const response = await api.get('/inventory/batches?limit=100');
      setBatches(response.data);
    } catch (err) {
      console.error('Failed to fetch batches:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatchDetails = async (batchId) => {
    try {
      const response = await api.get(`/inventory/batches/${batchId}`);
      setSelectedBatch(response.data);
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
            <h1 className="manager-greeting">Batch History</h1>
            <p className="manager-subtitle">View and track all inventory batches</p>
          </div>
        </div>
      </header>

      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon">
            <PackageIcon />
          </div>
          <div className="stat-content">
            <h3>{batches.length}</h3>
            <p>Total Batches</p>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Batch ID</th>
              <th>Date</th>
              <th>Status</th>
              <th>Items</th>
              <th>Created By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((batch) => (
              <tr key={batch.id}>
                <td>#{batch.id}</td>
                <td>{new Date(batch.created_at).toLocaleString()}</td>
                <td>
                  <span className="stock-badge in-stock">{batch.status}</span>
                </td>
                <td>{batch.items_count}</td>
                <td>{batch.created_by_name}</td>
                <td>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => fetchBatchDetails(batch.id)}
                  >
                    <EyeIcon />
                    <span>View</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedBatch && (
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
          onClick={() => setSelectedBatch(null)}
        >
          <div
            style={{
              background: 'var(--color-card-bg)',
              borderRadius: 'var(--radius-lg)',
              width: '100%',
              maxWidth: '480px',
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
              <h3
                style={{
                  fontFamily: 'var(--font-ui)',
                  fontSize: '1rem',
                  fontWeight: 600,
                  margin: 0,
                  color: 'var(--color-text-primary)',
                }}
              >
                Batch #{selectedBatch.id}
              </h3>
              <button
                onClick={() => setSelectedBatch(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-text-muted)',
                  padding: '0.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CloseIcon />
              </button>
            </div>
            <div style={{ padding: 'var(--space-lg)' }}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  marginBottom: 'var(--space-lg)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-secondary)' }}>
                  <ClockIcon />
                  <span>{new Date(selectedBatch.created_at).toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-secondary)' }}>
                  <UserIcon />
                  <span>{selectedBatch.created_by_name}</span>
                </div>
                <div style={{ color: 'var(--color-text-secondary)' }}>
                  Status:{' '}
                  <span
                    style={{
                      color: 'var(--color-success)',
                      fontWeight: 600,
                    }}
                  >
                    {selectedBatch.status}
                  </span>
                </div>
              </div>
              <div
                style={{
                  borderTop: '1px solid var(--color-card-border)',
                  paddingTop: 'var(--space-lg)',
                }}
              >
                <h4
                  style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'var(--color-text-secondary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: 'var(--space-md)',
                  }}
                >
                  Items
                </h4>
                <ul
                  style={{
                    listStyle: 'none',
                    padding: 0,
                    margin: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  {selectedBatch.items?.map((item) => (
                    <li
                      key={item.id}
                      style={{
                        padding: '0.625rem',
                        background: 'rgba(244, 162, 97, 0.06)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.875rem',
                        color: 'var(--color-text-primary)',
                      }}
                    >
                      <strong>{item.product_name}</strong> — {item.quantity} {item.unit}{' '}
                      <span style={{ color: 'var(--color-text-muted)' }}>({item.source})</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
