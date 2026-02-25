import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { flushQueue, getQueueSize } from '../../utils/offlineQueue';
import './Dashboard.css';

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

const countFormatter = new Intl.NumberFormat('en-US');

const formatETB = (value) => etbFormatter.format(Number(value || 0));
const formatCount = (value) => countFormatter.format(Number(value || 0));
const formatAxisETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M2.5 4.5h13" />
      <path d="M2.5 9h13" />
      <path d="M2.5 13.5h13" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M11.5 6.2A4.8 4.8 0 003 4.8" />
      <path d="M3 4.8V2.7" />
      <path d="M3 4.8h2" />
      <path d="M2.5 7.8A4.8 4.8 0 0011 9.6" />
      <path d="M11 9.6v2.1" />
      <path d="M11 11.7H9" />
    </svg>
  );
}

function DeltaArrow({ direction }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" {...STROKE_ICON_PROPS} strokeWidth="2">
      {direction === 'up' ? <path d="M5 8V2M2 5l3-3 3 3" /> : <path d="M5 2v6M2 5l3 3 3-3" />}
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M8 2l6.5 11H1.5L8 2z" />
      <path d="M8 6v4" />
      <path d="M8 11.5v.5" />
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

const getDeltaVariant = (isPositive, isInverseMetric = false) => {
  if (isInverseMetric) {
    return isPositive ? 'danger' : 'success';
  }
  return isPositive ? 'success' : 'danger';
};

// TODO(next refactor): move DeltaTrend + getDeltaVariant to client/src/components/ui/DeltaPill.jsx
function DeltaTrend({ value, isInverseMetric = false }) {
  if (value === null || value === undefined) return null;

  const isPositive = value >= 0;
  const direction = isPositive ? 'up' : 'down';
  const variant = getDeltaVariant(isPositive, isInverseMetric);
  const tone = variant === 'success' ? 'good' : 'risk';
  const absValue = Math.abs(value).toFixed(1);
  const sentence = isInverseMetric
    ? `${isPositive ? 'Higher' : 'Lower'} than 7-day average by ${absValue}%`
    : `${isPositive ? 'Up' : 'Down'} ${absValue}% from 7-day average`;

  return (
    <span
      className={`kpi-trend kpi-trend--${tone}`}
      aria-label={sentence}
    >
      <DeltaArrow direction={direction} />
      {sentence}
    </span>
  );
}

const useCountUp = (target, duration = 900, delay = 0) => {
  const numericTarget = Number(target || 0);
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [value, setValue] = useState(prefersReduced ? numericTarget : 0);

  useEffect(() => {
    if (prefersReduced) {
      setValue(numericTarget);
      return;
    }

    let rafId;
    const start = performance.now() + delay;

    const tick = (now) => {
      if (now < start) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(numericTarget * eased);
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, duration, delay, prefersReduced]);

  return value;
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const outlet = useOutletContext() ?? {};
  const {
    locations = [],
    openSidebar = () => {},
  } = outlet;

  const { user } = useAuth();

    const [dailyReport, setDailyReport] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [kpis, setKpis] = useState(null);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncStatus, setSyncStatus] = useState(() => (!navigator.onLine ? 'offline' : 'online'));

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const [daily, weekly, kpiRes, lowStockRes] = await Promise.all([
          api.get('/reports/daily'),
          api.get('/reports/weekly'),
          api.get('/reports/kpis').catch(() => ({ data: null })),
          api.get('/inventory/low-stock').catch(() => ({ data: { items: [] } })),
        ]);

        setDailyReport(daily.data);
        setWeeklyReport(weekly.data);
        setKpis(kpiRes.data);
        setLowStockItems(lowStockRes.data?.items || []);
        setLastUpdated(new Date().toISOString());
      } catch (err) {
        console.error('Failed to fetch reports:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const refreshQueueStatus = useCallback(async () => {
    try {
      const queued = await getQueueSize();
      setPendingCount(queued);
      setSyncStatus(!navigator.onLine ? 'offline' : 'online');
    } catch (err) {
      console.error('Failed to read queue status:', err);
    }
  }, []);

  useEffect(() => {
    refreshQueueStatus();
    const interval = setInterval(refreshQueueStatus, 12000);
    window.addEventListener('online', refreshQueueStatus);
    window.addEventListener('offline', refreshQueueStatus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', refreshQueueStatus);
      window.removeEventListener('offline', refreshQueueStatus);
    };
  }, [refreshQueueStatus]);

  const handleRetrySync = async () => {
    setSyncStatus('syncing');
    try {
      await flushQueue(api);
    } catch (err) {
      console.error('Sync retry failed:', err);
    } finally {
      await refreshQueueStatus();
    }
  };

  const firstName = useMemo(() => {
    const raw = user?.username || 'Admin';
    return raw.split(/[\s._-]+/)[0] || 'Admin';
  }, [user?.username]);

  const currentBranchName = useMemo(() => {
    if (locations.length && locations[0]?.name) {
      return locations[0].name;
    }
    return 'Main Branch';
  }, [locations]);

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const totalSales = Number(dailyReport?.sales?.total_sales || 0);
  const totalExpenses = Number(dailyReport?.expenses?.total_expenses || 0);
  const grossProfit = Number(dailyReport?.profit?.gross_profit || 0);
  const avgTransaction = Number(dailyReport?.sales?.avg_transaction || 0);
  const totalTransactions = Number(dailyReport?.sales?.total_transactions || 0);
  const expenseCount = Number(dailyReport?.expenses?.expense_count || 0);

  const weeklyExpenses = Number(weeklyReport?.summary?.total_expenses || 0);
  const weeklyNetProfit = Number(weeklyReport?.summary?.net_profit || 0);

  const salesByDay = Array.isArray(weeklyReport?.sales_by_day) ? weeklyReport.sales_by_day : [];
  const dayCount = salesByDay.length;

  const salesBaseline = dayCount > 0
    ? salesByDay.reduce((sum, day) => sum + Number(day.total_sales || 0), 0) / dayCount
    : null;
  const expenseBaseline = dayCount > 0 ? weeklyExpenses / dayCount : null;
  const profitBaseline = dayCount > 0 ? weeklyNetProfit / dayCount : null;
  const avgTransactionBaseline = Number(weeklyReport?.summary?.avg_transaction || 0) > 0
    ? Number(weeklyReport.summary.avg_transaction)
    : null;

  const revenueDelta = computeDelta(totalSales, salesBaseline);
  const expenseDelta = computeDelta(totalExpenses, expenseBaseline);
  const profitDelta = computeDelta(grossProfit, profitBaseline);
  const avgTransactionDelta = computeDelta(avgTransaction, avgTransactionBaseline);
  const animatedRevenue = useCountUp(totalSales, 900, 100);
  const animatedProfit = useCountUp(grossProfit, 900, 200);

  const profitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;

  const cashierTarget = Number(kpis?.goals?.cashier_order_target_seconds || 20);
  const cashierValue = Number(kpis?.avg_cashier_order_seconds || 0);
  const cashierOnTarget = cashierValue <= cashierTarget;
  const cashierProgress = Math.max(0, Math.min(100, (cashierTarget / Math.max(cashierValue, cashierTarget)) * 100));

  const batchTarget = Number(kpis?.goals?.batch_zero_retry_target_percent || 80);
  const batchValue = Number(kpis?.batch_zero_retry_rate_percent || 0);
  const batchOnTarget = batchValue >= batchTarget;
  const batchProgress = Math.max(0, Math.min(100, (batchValue / Math.max(batchTarget, 1)) * 100));

  const cards = [
    {
      key: 'revenue',
      label: 'Daily Revenue',
      formattedValue: formatETB(animatedRevenue),
      contextText: `${formatCount(totalTransactions)} transactions • ${formatETB(avgTransaction)} average`,
      delta: revenueDelta,
      isInverseMetric: false,
      size: 'hero',
      variant: 'revenue',
    },
    {
      key: 'profit',
      label: 'Daily Profit',
      formattedValue: formatETB(animatedProfit),
      contextText: `Gross margin: ${profitMargin.toFixed(1)}%`,
      delta: profitDelta,
      isInverseMetric: false,
      size: 'hero',
      variant: 'profit',
    },
    {
      key: 'expenses',
      label: 'Daily Expenses',
      formattedValue: formatETB(totalExpenses),
      contextText: `${formatCount(expenseCount)} expenses`,
      delta: expenseDelta,
      isInverseMetric: true,
      size: 'secondary',
      variant: 'expense',
    },
    {
      key: 'avg-transaction',
      label: 'Avg Transaction',
      formattedValue: formatETB(avgTransaction),
      contextText: 'Per transaction',
      delta: avgTransactionDelta,
      isInverseMetric: false,
      size: 'secondary',
      variant: 'revenue',
    },
    {
      key: 'cashier-time',
      label: 'Cashier Time',
      formattedValue: cashierValue.toFixed(1),
      unit: 's',
      contextText: 'Order processing pace',
      delta: null,
      isInverseMetric: true,
      size: 'secondary',
      variant: 'operational',
      targetValue: `< ${cashierTarget}s`,
      isOnTarget: cashierOnTarget,
      showProgress: true,
      progressPercent: cashierProgress,
    },
    {
      key: 'batch-success',
      label: 'Batch Success',
      formattedValue: batchValue.toFixed(1),
      unit: '%',
      contextText: 'Zero-retry fulfillment rate',
      delta: null,
      isInverseMetric: false,
      size: 'secondary',
      variant: 'operational',
      targetValue: `${batchTarget}%`,
      isOnTarget: batchOnTarget,
      showProgress: true,
      progressPercent: batchProgress,
    },
  ];

  const lowStockCount = lowStockItems.length;

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="dashboard-header-left">
          <button
            type="button"
            className="dashboard-mobile-menu"
            onClick={openSidebar}
            aria-label="Open sidebar"
          >
            <MenuIcon />
          </button>
          <div>
            <h1 className="dashboard-greeting">
              {getGreeting()}, {firstName}
            </h1>
            <p className="dashboard-date">
              {formattedDate} - {currentBranchName}
            </p>
          </div>
        </div>

        <div className="dashboard-header-right">
          <button type="button" className="refresh-indicator" onClick={refreshQueueStatus}>
            <RefreshIcon />
            <span>
              {lastUpdated
                ? `Updated ${new Date(lastUpdated).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
                : 'Loading updates'}
            </span>
          </button>
        </div>
      </header>

      <section className="kpi-section">
        {cards.map((card) => (
          <article
            key={card.key}
            className={`kpi-card kpi-card--${card.size} kpi-card--${card.variant} ${card.size === 'secondary' ? 'kpi-card--secondary' : ''}`}
          >
            <div className="kpi-title-row">
              <span className="kpi-card-label">{card.label}</span>
            </div>
            <div className="kpi-trend-row">
              {card.delta === null || card.delta === undefined ? (
                <span className="kpi-trend-slot" aria-hidden="true" />
              ) : (
                <DeltaTrend value={card.delta} isInverseMetric={card.isInverseMetric} />
              )}
            </div>
            <div className="kpi-value-row">
              <span className="kpi-number">{card.formattedValue}</span>
              {card.unit && <span className="kpi-unit">{card.unit}</span>}
            </div>
            <div className="kpi-footer-row">
              <span className="kpi-context">{card.contextText}</span>
              {card.targetValue && (
                <span className={`kpi-target ${card.isOnTarget ? 'on-target' : 'off-target'}`}>
                  Target: {card.targetValue}
                </span>
              )}
            </div>
            {card.showProgress && (
              <div
                className="kpi-progress-track"
                role="progressbar"
                aria-valuenow={Math.round(card.progressPercent)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${card.label} ${Math.round(card.progressPercent)} percent of target`}
              >
                <div className="kpi-progress-fill" style={{ '--progress-target': `${Math.min(card.progressPercent, 100)}%` }} />
              </div>
            )}
          </article>
        ))}
      </section>

      <section className="charts-section">
        <article className="chart-card">
          <h3 className="chart-card-title">Weekly Sales Trend</h3>
          <div className="chart-wrapper" role="img" aria-label="Weekly sales trend in Ethiopian Birr across recent days">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={salesByDay} margin={{ top: 8, right: 14, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="#E2D4C0" strokeDasharray="4 4" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  tick={{ fill: '#9C7B60', fontSize: 12, fontFamily: 'DM Sans' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisETB}
                  tick={{ fill: '#9C7B60', fontSize: 12, fontFamily: 'DM Sans' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value) => formatETB(value)}
                  labelFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  contentStyle={{
                    backgroundColor: '#2D1F14',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 12px',
                  }}
                  labelStyle={{
                    color: '#F7EDE0',
                    fontFamily: 'DM Sans',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '4px',
                  }}
                  itemStyle={{
                    color: '#C4956A',
                    fontFamily: 'DM Sans',
                    fontSize: '12px',
                  }}
                  cursor={{ stroke: 'rgba(244,162,97,0.20)', strokeWidth: 1 }}
                />
                <Line
                  type="monotone"
                  dataKey="total_sales"
                  stroke="#F4A261"
                  strokeWidth={2.5}
                  dot={{ fill: '#F4A261', stroke: '#FFFAF5', strokeWidth: 2, r: 4 }}
                  activeDot={{ fill: '#F4A261', stroke: '#FFFAF5', strokeWidth: 3, r: 6 }}
                  name="Sales"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-card">
          <h3 className="chart-card-title">Top Products Today</h3>
          <div className="chart-wrapper" role="img" aria-label="Top products ranked by daily revenue in Ethiopian Birr">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={dailyReport?.top_products?.slice(0, 5) || []} margin={{ top: 8, right: 10, left: 4, bottom: 0 }}>
                <CartesianGrid stroke="#E2D4C0" strokeDasharray="4 4" />
                <XAxis
                  dataKey="name"
                  tickFormatter={(name) => (name?.length > 14 ? `${name.slice(0, 14)}...` : name)}
                  tick={{ fill: '#9C7B60', fontSize: 12, fontFamily: 'DM Sans' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisETB}
                  tick={{ fill: '#9C7B60', fontSize: 12, fontFamily: 'DM Sans' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value) => formatETB(value)}
                  contentStyle={{
                    backgroundColor: '#2D1F14',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 12px',
                  }}
                  labelStyle={{
                    color: '#F7EDE0',
                    fontFamily: 'DM Sans',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '4px',
                  }}
                  itemStyle={{
                    color: '#C4956A',
                    fontFamily: 'DM Sans',
                    fontSize: '12px',
                  }}
                  cursor={{ stroke: 'rgba(244,162,97,0.20)', strokeWidth: 1 }}
                />
                <Bar dataKey="revenue" fill="#F4A261" radius={[4, 4, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="alerts-section">
        <div className="alerts-header">
          <span className="alerts-title">Stock Alerts</span>
          <span className={`alerts-count ${lowStockCount > 0 ? 'alerts-count--warning' : 'alerts-count--safe'}`}>
            {lowStockCount > 0 ? `${lowStockCount} items need attention` : 'All clear'}
          </span>
        </div>

        <div className="alerts-list">
          {lowStockItems.length > 0 ? (
            lowStockItems.map((item) => (
              <div key={item.id} className={`alert-item alert-item--${item.severity}`}>
                <div className="alert-item-name">{item.name}</div>
                <div className="alert-item-stock">
                  {item.current} {item.unit} remaining
                </div>
                <div className="alert-item-threshold">
                  Min: {item.threshold} {item.unit}
                </div>
                <span className="alert-item-icon" aria-hidden="true">
                  <AlertIcon />
                </span>
              </div>
            ))
          ) : (
            <div className="alerts-empty-state">
              <span className="alerts-empty-icon" aria-hidden="true">
                <AlertIcon />
              </span>
              <p>Stock levels are looking good today.</p>
            </div>
          )}
        </div>
      </section>

      {syncStatus === 'offline' && (
        <div className="sync-bar sync-bar--offline" role="status" aria-live="polite">
          Offline - {pendingCount} operations queued locally
          <button type="button" className="sync-retry" onClick={handleRetrySync}>
            Retry now
          </button>
        </div>
      )}

      {syncStatus === 'syncing' && (
        <div className="sync-bar sync-bar--syncing" role="status" aria-live="polite">
          Syncing {pendingCount} operations...
        </div>
      )}
    </div>
  );
}
