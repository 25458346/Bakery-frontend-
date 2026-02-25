import { useEffect, useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import api from '../../api/axios';
import './Manager.css';

const STROKE_ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.5',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const etbFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'ETB',
  currencyDisplay: 'code',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatETB = (value) => etbFormatter.format(Number(value || 0));
const formatCount = (value) => new Intl.NumberFormat('en-US').format(Number(value || 0));

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M2.5 4.5h13" />
      <path d="M2.5 9h13" />
      <path d="M2.5 13.5h13" />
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

function CurrencyIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6v12" />
      <path d="M8 9c0-1.5 1.5-2 4-2s4 .5 4 2c0 1.5-1.5 2-4 2" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <circle cx="9" cy="20" r="1" />
      <circle cx="18" cy="20" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M12 2l9 15H3l9-15z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function TrendingUpIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS} strokeWidth="2">
      <path d="M2 11l5-5 3 3 7-7" />
      <path d="M8 11h7v0" />
    </svg>
  );
}

function TrendingDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS} strokeWidth="2">
      <path d="M2 5l5 5 3-3 7 7" />
      <path d="M8 5h7v0" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

function computeDelta(current, baseline) {
  const numericCurrent = Number(current);
  const numericBaseline = Number(baseline);
  if (!Number.isFinite(numericCurrent) || !Number.isFinite(numericBaseline) || numericBaseline <= 0) {
    return null;
  }
  return ((numericCurrent - numericBaseline) / numericBaseline) * 100;
}

export default function ManagerDashboard() {
  const { openSidebar } = useOutletContext();
  const [dailyReport, setDailyReport] = useState(null);
  const [kpis, setKpis] = useState(null);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [recentBatches, setRecentBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [dailyRes, kpiRes, lowStockRes, batchesRes] = await Promise.all([
          api.get('/reports/daily'),
          api.get('/reports/kpis').catch(() => ({ data: null })),
          api.get('/inventory/low-stock').catch(() => ({ data: { items: [] } })),
          api.get('/inventory/batches?limit=5').catch(() => ({ data: [] })),
        ]);

        setDailyReport(dailyRes.data);
        setKpis(kpiRes.data);
        setLowStockItems(lowStockRes.data?.items || []);
        setRecentBatches(batchesRes.data || []);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const stats = useMemo(() => {
    const todaySales = dailyReport?.sales?.total_amount || 0;
    const todayTransactions = dailyReport?.sales?.count || 0;
    const yesterdaySales = dailyReport?.yesterday_sales || 0;
    const salesDelta = computeDelta(todaySales, yesterdaySales);

    const totalRevenue = kpis?.total_revenue || 0;
    const totalOrders = kpis?.total_orders || 0;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return {
      todaySales,
      todayTransactions,
      salesDelta,
      totalRevenue,
      totalOrders,
      avgOrderValue,
    };
  }, [dailyReport, kpis]);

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
          <button
            type="button"
            className="manager-mobile-menu"
            onClick={openSidebar}
            aria-label="Open sidebar"
          >
            <MenuIcon />
          </button>
          <div>
            <h1 className="manager-greeting">Dashboard</h1>
            <p className="manager-subtitle">Branch Performance Overview</p>
          </div>
        </div>
      </header>

      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--color-brand)', color: 'white' }}>
            <CurrencyIcon />
          </div>
          <div className="stat-content">
            <h3>{formatETB(stats.todaySales)}</h3>
            <p>Today's Sales</p>
            {stats.salesDelta !== null && (
              <span className={`stat-delta ${stats.salesDelta >= 0 ? 'positive' : 'negative'}`}>
                {stats.salesDelta >= 0 ? <TrendingUpIcon /> : <TrendingDownIcon />}
                {Math.abs(stats.salesDelta).toFixed(1)}% vs yesterday
              </span>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--color-success)', color: 'white' }}>
            <CartIcon />
          </div>
          <div className="stat-content">
            <h3>{stats.todayTransactions}</h3>
            <p>Transactions Today</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#6366F1', color: 'white' }}>
            <PackageIcon />
          </div>
          <div className="stat-content">
            <h3>{formatETB(stats.avgOrderValue)}</h3>
            <p>Avg Order Value</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: lowStockItems.length > 0 ? 'var(--color-warning)' : 'var(--color-success)', color: 'white' }}>
            <AlertIcon />
          </div>
          <div className="stat-content">
            <h3>{lowStockItems.length}</h3>
            <p>Low Stock Alerts</p>
          </div>
        </div>
      </div>

      <div className="manager-grid">
        <div className="card">
          <div className="card-header">
            <h3>
              <SendIcon />
              Recent Batches
            </h3>
          </div>
          <div className="card-body">
            {recentBatches.length === 0 ? (
              <p className="text-muted">No recent batches</p>
            ) : (
              <div className="batches-list">
                {recentBatches.map((batch) => (
                  <div key={batch.id} className="batch-item">
                    <div className="batch-info">
                      <span className="batch-id">#{batch.id}</span>
                      <span className="batch-date">
                        {new Date(batch.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="batch-meta">
                      <span className="batch-items">{batch.items_count || 0} items</span>
                      <span className={`batch-status status-${batch.status}`}>
                        {batch.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>
              <AlertIcon />
              Low Stock Alerts
            </h3>
          </div>
          <div className="card-body">
            {lowStockItems.length === 0 ? (
              <p className="text-muted" style={{ color: 'var(--color-success)' }}>
                All stock levels are healthy
              </p>
            ) : (
              <div className="alerts-list">
                {lowStockItems.slice(0, 5).map((item) => (
                  <div key={item.product_id} className="alert-item">
                    <span className="alert-product">{item.product_name}</span>
                    <span className="alert-qty">{item.quantity} units</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
