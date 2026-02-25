# Codex Execution Prompt — Sina Sweets Dashboard 10/10 Implementation
# Self-Consistency Standard: Every decision in this prompt traces to a locked
# session decision, a research benchmark, or a Tree of Thought audit finding.
# No judgment calls left to the developer. Zero interpretation space.

---

## IDENTITY CONTRACT — READ BEFORE TOUCHING ANY FILE

You are implementing a professional artisan bakery operations dashboard for Sina Sweets.
The current implementation scores 7.0/10 against Linear, Stripe, and Vercel benchmarks.
This prompt closes every gap. The target is 10/10.

The five bugs from the audit are not cosmetic. They are trust failures:
- Expense delta showing teal positive = wrong business signal to the admin
- Target label duplicated = signals broken implementation to any stakeholder
- Sidebar scroll = hides navigation from the person running the business
- "admin" in greeting = treats the owner as a system identifier
- Logo too small = brand identity failing at 24px

Every fix in this prompt is grounded in a specific audit finding or research standard.
Nothing here is opinion. Everything is traceable.

---

## SCOPE — EXACTLY FOUR FILES

```
client/src/components/Layout.jsx
client/src/components/Layout.css
client/src/pages/admin/Dashboard.jsx
client/src/pages/admin/Dashboard.css
```

No other files. No new dependencies. No backend changes. No route changes.
No auth modifications. No manager/cashier scope creep.

---

## FIX 1 — EXPENSE DELTA COLOR INVERSION
### File: Dashboard.jsx
### Severity from audit: Critical — misleading business signal

### The Problem
The delta pill on Daily Expenses card renders teal/green for ↑100% vs 7d avg.
A 100% expense increase is the worst possible reading. Rendering it as "positive"
gives the admin incorrect information through the fastest information channel (color).

### The Fix — Exact Implementation

Create a shared delta pill component with direction-aware semantics:

```jsx
// Add this utility above the Dashboard component
const getDeltaVariant = (isPositive, isInverseMetric = false) => {
  // Inverse metrics: higher = worse (Expenses, Cashier Time)
  // Normal metrics: higher = better (Revenue, Profit, Avg Transaction, Batch Success)
  if (isInverseMetric) {
    return isPositive ? 'danger' : 'success';
  }
  return isPositive ? 'success' : 'danger';
};

// Delta pill component — inline SVG arrows, NO icon library
const DeltaPill = ({ value, isInverseMetric = false }) => {
  if (value === null || value === undefined) return null;
  const isPositive = value >= 0;
  const variant = getDeltaVariant(isPositive, isInverseMetric);
  const absValue = Math.abs(value).toFixed(1);

  return (
    <span
      className={`kpi-delta kpi-delta--${variant}`}
      aria-label={`${isPositive ? 'Up' : 'Down'} ${absValue} percent versus 7 day average`}
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        aria-hidden="true">
        {isPositive
          ? <path d="M5 8V2M2 5l3-3 3 3"/>
          : <path d="M5 2v6M2 5l3 3 3-3"/>
        }
      </svg>
      {absValue}% vs 7d avg
    </span>
  );
};
```

Apply to each card with correct `isInverseMetric` flag:
```jsx
// Revenue — normal metric
<DeltaPill value={revenueDelta} isInverseMetric={false} />

// Profit — normal metric
<DeltaPill value={profitDelta} isInverseMetric={false} />

// Expenses — INVERSE metric (up = bad)
<DeltaPill value={expensesDelta} isInverseMetric={true} />

// Avg Transaction — normal metric
<DeltaPill value={avgTransactionDelta} isInverseMetric={false} />

// Cashier Time — INVERSE metric (up = slower = bad)
<DeltaPill value={cashierTimeDelta} isInverseMetric={true} />

// Batch Success — normal metric (up = better)
<DeltaPill value={batchSuccessDelta} isInverseMetric={false} />
```

### CSS for delta pills — exact values, no teal allowed
```css
.kpi-delta {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-family: var(--font-ui);
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 100px;
  letter-spacing: 0.01em;
}

/* Success — warm forest green — NOT teal, NOT #10B981, NOT #2AAA8A */
.kpi-delta--success {
  color: #3D6B4F;
  background-color: #EBF3EF;
}

/* Danger — warm red */
.kpi-delta--danger {
  color: #B84040;
  background-color: #FBEBEB;
}
```

### Verification
- [ ] Expenses ↑ renders in red (#B84040 background #FBEBEB)
- [ ] Expenses ↓ renders in green (#3D6B4F background #EBF3EF)
- [ ] Revenue ↑ renders in green
- [ ] Revenue ↓ renders in red
- [ ] Cashier Time ↑ renders in red (slower = worse)
- [ ] Zero teal (#2AAA8A or similar) anywhere in dashboard

---

## FIX 2 — TARGET LABEL DUPLICATION
### File: Dashboard.jsx + Dashboard.css
### Severity from audit: Critical — visible rendering bug

### The Problem
Cashier Time card shows "Target: < 20s    Target: < 20s" side by side.
Batch Success shows "Target: 80%    Target: 80%".
The target label is rendering twice — once from the progress bar component
and once from the card context line.

### The Fix — Exact Implementation

The KPI card component must have ONE target label source.
Audit the card render and remove the duplicate. The final structure must be:

```jsx
{/* CASHIER TIME CARD — exact structure */}
<div className="kpi-card kpi-card--secondary kpi-card--operational">
  <div className="kpi-card-header">
    <span className="kpi-card-label">CASHIER TIME</span>
    {/* Delta hidden for operational cards when no true 7d baseline */}
  </div>
  <div className="kpi-card-value">
    <span className="kpi-number">{cashierTime}</span>
    <span className="kpi-unit">s</span>
  </div>
  <div className="kpi-card-footer">
    {/* TARGET LABEL RENDERS EXACTLY ONCE — here, not in progress bar */}
    <span className="kpi-target kpi-target--on">
      Target: &lt; {cashierTimeTarget}s
    </span>
  </div>
  {/* Progress bar — NO label inside, visual only */}
  <div className="kpi-progress-track" role="progressbar"
    aria-valuenow={cashierTimePercent}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-label={`Cashier time ${cashierTimePercent}% of target`}>
    <div
      className="kpi-progress-fill"
      style={{ '--progress-target': `${cashierTimePercent}%` }}
    />
  </div>
</div>
```

```css
/* Progress bar — ZERO text content, visual only */
.kpi-progress-track {
  height: 4px;
  background-color: rgba(244, 162, 97, 0.15);
  border-radius: 2px;
  margin-top: var(--space-md);
  overflow: hidden;
}

.kpi-progress-fill {
  height: 100%;
  width: var(--progress-target, 0%);
  border-radius: 2px;
  background: linear-gradient(90deg, var(--color-brand) 0%, var(--color-brand-dark) 100%);
  animation: progressFill 0.8s ease 0.5s both;
}
```

### Verification
- [ ] "Target: < 20s" appears exactly once on Cashier Time card
- [ ] "Target: 80%" appears exactly once on Batch Success card
- [ ] Progress bar contains zero text nodes
- [ ] Progress bar has correct ARIA role and labels

---

## FIX 3 — SIDEBAR SCROLL ELIMINATION
### File: Layout.jsx + Layout.css
### Severity from audit: High — hides navigation items

### The Problem
The sidebar overflows its viewport height, causing a browser scrollbar.
Nav items "Sync Queue" and "Branches & Staff" are hidden below the fold.

### The Fix — Exact Implementation

Three simultaneous changes:

**Change A — Reduce nav item padding:**
```css
/* Current estimated value causing overflow */
.nav-item {
  padding: 0.625rem var(--space-lg); /* approx 10px vertical */
}

/* Fix — reduce to fit 10 items */
.nav-item {
  padding: 0.5rem var(--space-lg); /* 8px vertical — saves 20px total */
}
```

**Change B — Reduce nav label font size:**
```css
.nav-item-label {
  font-size: 0.8125rem; /* was 0.875rem — saves line height */
  line-height: 1.3;
}
```

**Change C — Hide browser scrollbar, allow overflow gracefully:**
```css
.sidebar {
  overflow-y: auto;
  overflow-x: hidden;
  /* Hide scrollbar but allow scroll if viewport is extremely short */
  scrollbar-width: none; /* Firefox */
}
.sidebar::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}
```

**Change D — Reduce sidebar brand block padding:**
```css
.sidebar-brand {
  padding: var(--space-md) var(--space-lg);  /* was var(--space-lg) */
  margin-bottom: var(--space-sm);            /* was var(--space-md) */
}
```

**Change E — Tighten user block:**
```css
.sidebar-user {
  padding: var(--space-sm) var(--space-lg);  /* was var(--space-md) */
}
```

These five micro-adjustments together recover approximately 40-50px of vertical space
without visually degrading any sidebar element at standard laptop viewport heights (768px+).

### Verification
- [ ] All 10 nav items visible without scrolling at 900px viewport height
- [ ] No browser scrollbar visible on sidebar at 1080px viewport height
- [ ] "Sync Queue" and "Branches & Staff" visible in the nav list
- [ ] Sidebar items are not visually cramped — minimum 36px touch target maintained

---

## FIX 4 — GREETING NAME RESOLUTION
### File: Dashboard.jsx
### Severity from audit: Medium — treats owner as system identifier

### The Problem
"Good evening, admin" uses the raw username literal.
The admin's name resolves to "admin" because firstName is not being accessed.

### The Fix — Exact Implementation

```jsx
// Add this utility above the Dashboard component
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
};

// Name resolution — waterfall through available sources
const resolveDisplayName = (user) => {
  if (!user) return 'there';
  // Try first name field
  if (user.firstName && user.firstName.trim()) {
    return user.firstName.trim();
  }
  // Try full name split
  if (user.name && user.name.trim()) {
    return user.name.trim().split(' ')[0];
  }
  // Try username — capitalize it at minimum
  if (user.username && user.username.trim()) {
    const u = user.username.trim();
    return u.charAt(0).toUpperCase() + u.slice(1);
  }
  return 'there'; // Final fallback: "Good evening, there" — still human
};

// In the Dashboard component:
const displayName = resolveDisplayName(user);

// In JSX:
<h1 className="dashboard-greeting">
  {getGreeting()}, {displayName}
</h1>
```

Result progression:
- If user has firstName "Mohammed" → "Good evening, Mohammed"
- If user has name "Mohammed Ali" → "Good evening, Mohammed"
- If user has username "admin" → "Good evening, Admin" (capitalized)
- If no user data → "Good evening, there"

Every outcome is more human than "Good evening, admin".

### Verification
- [ ] Greeting never shows lowercase "admin"
- [ ] Greeting resolves firstName if available
- [ ] Greeting capitalizes username as fallback
- [ ] Greeting time segment changes correctly across morning/afternoon/evening

---

## FIX 5 — SIDEBAR LOGO SIZE
### File: Layout.css
### Severity from audit: Medium — brand mark not legible

### The Problem
The sidebar logo is rendering at approximately 24-28px height.
At this size the fox/chef illustration is indistinguishable.
The plan specced 36px height.

### The Fix

```css
.sidebar-logo {
  height: 40px;      /* Increased from 36px — orange mark detail now legible */
  width: auto;
  object-fit: contain;
  display: block;
  opacity: 1;        /* Remove 0.92 — SVG has correct colors natively */
  /* No filter. SVG asset handles dark-background rendering. */
}

/* Ensure parent container does not constrain height */
.sidebar-brand {
  align-items: flex-start; /* Prevent stretching */
}

/* If temporary PNG filter is still active during SVG transition: */
.sidebar-logo.filter-active {
  filter: brightness(0) invert(1);
  opacity: 0.88;
}
/* Remove .filter-active class when SVG asset is confirmed ready */
```

### Verification
- [ ] Logo renders at 40px height in sidebar
- [ ] Orange fox/chef illustration visible and distinguishable
- [ ] Cream circular outline visible on espresso background
- [ ] opacity is 1.0 — not 0.92

---

## UPGRADE 1 — SIDEBAR TAGLINE CORRECTION
### File: Layout.jsx
### From audit: "OPERATIONS SYSTEM" is generic — plan specified "ARTISAN BAKERY OPS"

```jsx
<div className="sidebar-brand">
  <img
    src="/images/sina-logo-light.svg"
    alt="Sina Sweets"
    className="sidebar-logo"
    width="120"
    height="40"
    loading="eager"
    onError={(e) => { e.currentTarget.style.display = 'none'; }}
  />
  <span className="sidebar-wordmark">Sina Sweets</span>
  {/* Corrected tagline — brand-specific, not generic */}
  <span className="sidebar-tagline">ARTISAN BAKERY OPS</span>
</div>
```

---

## UPGRADE 2 — SEARCH FUNCTIONALITY
### File: Layout.jsx + Layout.css + Dashboard.jsx
### From research: Gap vs Linear/Stripe/Vercel — search is the #1 missing feature

### What moves score from 8.2 → 8.8

```jsx
// Add to sidebar, below brand block, above nav list
// This is frontend-only search — no new API endpoint needed
// Searches nav items and recently viewed pages from local state

const [searchQuery, setSearchQuery] = useState('');
const [searchFocused, setSearchFocused] = useState(false);

const navItems = [
  { label: 'Dashboard', path: '/admin', keywords: ['home', 'overview', 'kpi'] },
  { label: 'Products', path: '/admin/products', keywords: ['items', 'menu', 'catalogue'] },
  { label: 'Inventory', path: '/admin/inventory', keywords: ['stock', 'warehouse', 'levels'] },
  { label: 'Sales', path: '/admin/sales', keywords: ['orders', 'transactions', 'revenue'] },
  { label: 'Expenses', path: '/admin/expenses', keywords: ['costs', 'spending', 'bills'] },
  { label: 'Staff Payments', path: '/admin/payments', keywords: ['wages', 'salary', 'staff'] },
  { label: 'Reports', path: '/admin/reports', keywords: ['analytics', 'export', 'summary'] },
  { label: 'Notifications', path: '/admin/notifications', keywords: ['alerts', 'messages'] },
  { label: 'Sync Queue', path: '/admin/sync', keywords: ['offline', 'queue', 'sync'] },
  { label: 'Branches & Staff', path: '/admin/branches', keywords: ['locations', 'team'] },
];

const filteredNav = searchQuery.trim()
  ? navItems.filter(item =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.keywords.some(k => k.includes(searchQuery.toLowerCase()))
    )
  : navItems;

// JSX in sidebar:
<div className="sidebar-search">
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
    aria-hidden="true">
    <circle cx="6" cy="6" r="4"/>
    <path d="M10 10l2.5 2.5"/>
  </svg>
  <input
    type="search"
    className="sidebar-search-input"
    placeholder="Search..."
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
    onFocus={() => setSearchFocused(true)}
    onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
    aria-label="Search navigation"
  />
  {searchQuery && (
    <button
      type="button"
      className="sidebar-search-clear"
      onClick={() => setSearchQuery('')}
      aria-label="Clear search"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M2 2l6 6M8 2l-6 6"/>
      </svg>
    </button>
  )}
</div>
```

```css
.sidebar-search {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin: 0 var(--space-sm) var(--space-sm);
  padding: 0.5rem var(--space-sm);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-sidebar-divider);
  background-color: rgba(247, 237, 224, 0.06);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.sidebar-search:focus-within {
  border-color: var(--color-brand-border);
  background-color: rgba(244, 162, 97, 0.08);
}

.sidebar-search svg {
  color: var(--color-sidebar-muted);
  flex-shrink: 0;
}

.sidebar-search-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  font-family: var(--font-ui);
  font-size: 0.8125rem;
  color: var(--color-sidebar-text);
  min-width: 0;
}

.sidebar-search-input::placeholder {
  color: var(--color-sidebar-muted);
}

.sidebar-search-clear {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-sidebar-muted);
  padding: 0;
  display: flex;
  align-items: center;
  transition: color 0.15s ease;
}

.sidebar-search-clear:hover {
  color: var(--color-sidebar-text);
}
```

---

## UPGRADE 3 — MICRO-INTERACTION POLISH
### File: Dashboard.css
### What moves score from 8.8 → 9.2

These are the details that separate 8/10 from 10/10.
They are invisible when correct and glaringly absent when missing.

### KPI Card Hover State — Depth Signal
```css
.kpi-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  will-change: transform;
}

.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow:
    0 16px 48px rgba(45, 31, 20, 0.14),
    0 4px  16px rgba(45, 31, 20, 0.08);
}

/* Hero cards lift more — they are more important */
.kpi-card--hero:hover {
  transform: translateY(-3px);
  box-shadow:
    0 20px 56px rgba(45, 31, 20, 0.16),
    0 6px  20px rgba(45, 31, 20, 0.10);
}
```

### Branch Pill Interaction
```css
.branch-selector {
  transition: all 0.15s ease;
}

.branch-selector:hover {
  border-color: var(--color-brand);
  box-shadow: 0 0 0 3px rgba(244, 162, 97, 0.15);
  transform: none; /* Pill never moves — it's a selector, not a button */
}
```

### Nav Item Transition — Precise Timing
```css
.nav-item {
  transition: background-color 0.12s ease, color 0.12s ease;
}

/* Active rail animation — slides in on mount */
.nav-item.active::before {
  animation: railSlideIn 0.25s ease both;
}

@keyframes railSlideIn {
  from { opacity: 0; transform: translateY(-50%) scaleY(0.4); }
  to   { opacity: 1; transform: translateY(-50%) scaleY(1); }
}
```

### KPI Number Count-Up Animation
```jsx
// Add this hook — pure JS, no library
const useCountUp = (target, duration = 800, delay = 0) => {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!target) return;
    const startTime = Date.now() + delay;
    const numericTarget = parseFloat(String(target).replace(/[^0-9.]/g, ''));

    const tick = () => {
      const now = Date.now();
      if (now < startTime) { requestAnimationFrame(tick); return; }
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(numericTarget * eased);
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }, [target, duration, delay]);

  return value;
};

// Usage on hero KPI cards:
const revenueAnimated = useCountUp(dailyRevenue, 900, 100);
const profitAnimated = useCountUp(dailyProfit, 900, 200);

// Render:
<span className="kpi-number">
  ETB {revenueAnimated.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
</span>
```

---

## UPGRADE 4 — PAGE BACKGROUND TEXTURE
### File: Dashboard.css
### What moves score from 9.2 → 9.6

The flat `#F0E8DC` background is correct but lifeless. A subtle noise texture
adds warmth and depth that reads as intentional craft — appropriate for a
bakery operations system that serves artisan bakers.

```css
.main-content {
  background-color: var(--color-page-bg);
  /* Subtle grain — NOT a visible pattern, just warmth */
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E");
  background-repeat: repeat;
  background-size: 256px 256px;
}
```

The `opacity: 0.03` means this texture is felt, not seen.
It creates tonal richness without competing with any content.
This is the "grain overlay" technique used in premium web products.

---

## UPGRADE 5 — CHART TOOLTIP COMPLETE OVERRIDE
### File: Dashboard.jsx
### From audit: labelStyle and itemStyle missing — tooltip text invisible

```jsx
// Complete Recharts tooltip override — all four style objects required
<Tooltip
  contentStyle={{
    backgroundColor: '#2D1F14',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 14px',
    boxShadow: '0 8px 24px rgba(45,31,20,0.3)',
  }}
  labelStyle={{
    color: '#F7EDE0',
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '6px',
    display: 'block',
  }}
  itemStyle={{
    color: '#F4A261',
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    fontWeight: 500,
    padding: '1px 0',
  }}
  cursor={{
    stroke: 'rgba(244, 162, 97, 0.15)',
    strokeWidth: 1,
    fill: 'rgba(244, 162, 97, 0.04)',
  }}
  formatter={(value) => [
    `ETB ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    ''  // Label comes from labelStyle above
  ]}
/>
```

---

## UPGRADE 6 — ACCESSIBILITY COMPLETION
### File: Dashboard.jsx + Layout.jsx

### Skip Link — First element in DOM
```jsx
// Add as first child of <body> or app root
<a href="#main-content" className="skip-link">
  Skip to main content
</a>
```

```css
.skip-link {
  position: absolute;
  top: -100%;
  left: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  background-color: var(--color-brand);
  color: #FFFFFF;
  font-family: var(--font-ui);
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: var(--radius-sm);
  text-decoration: none;
  z-index: 9999;
  transition: top 0.1s ease;
}

.skip-link:focus {
  top: var(--space-md);
}
```

### Main Content Landmark
```jsx
<main id="main-content" className="main-content" role="main">
  {/* Dashboard content */}
</main>
```

### Sidebar Landmark
```jsx
<nav
  id="admin-sidebar"
  className={`sidebar ${sidebarOpen ? 'open' : ''}`}
  aria-label="Admin navigation"
>
```

---

## COMPLETE VERIFICATION CHECKLIST — 10/10 STANDARD

### Bug Fixes (5 critical)
- [ ] Expenses delta renders RED when up — never teal or green
- [ ] Cashier Time delta renders RED when up (slower = worse)
- [ ] Revenue/Profit/Batch Success delta renders GREEN when up
- [ ] "Target: < 20s" appears exactly once on Cashier Time card
- [ ] "Target: 80%" appears exactly once on Batch Success card
- [ ] Sidebar shows all 10 nav items without scrolling at 900px viewport
- [ ] No browser scrollbar on sidebar
- [ ] Greeting shows firstName, capitalized name, or "there" — never lowercase "admin"
- [ ] Logo renders at 40px height with orange illustration visible
- [ ] opacity: 1.0 on .sidebar-logo — no partial transparency

### Upgrades (6 performance lifts)
- [ ] Sidebar tagline reads "ARTISAN BAKERY OPS" — not "OPERATIONS SYSTEM"
- [ ] Search input present in sidebar below brand block
- [ ] Search filters nav items in real time
- [ ] Search clear button (×) appears when query is non-empty
- [ ] KPI cards lift 2px on hover with shadow increase
- [ ] Hero cards lift 3px on hover
- [ ] Active nav rail animates in on mount
- [ ] Hero KPI numbers count up from 0 on page load (800ms ease-out)
- [ ] Page background has subtle grain texture at opacity 0.03
- [ ] Recharts tooltip shows warm text — no dark text on dark background
- [ ] Tooltip labelStyle uppercase muted cream
- [ ] Tooltip itemStyle brand orange values
- [ ] Skip link present and functional on keyboard Tab
- [ ] main#main-content has role="main"
- [ ] sidebar nav has aria-label="Admin navigation"

### Identity (from all previous audits)
- [ ] Zero purple anywhere — rg check passes
- [ ] Zero teal (#2AAA8A or similar) anywhere
- [ ] Zero emoji in JSX or CSS content
- [ ] Zero lucide-react imports in redesigned files
- [ ] Zero $ currency symbol in admin dashboard
- [ ] Playfair Display on KPI numbers only
- [ ] DM Sans on all UI text
- [ ] All inline SVG icons: stroke-based, currentColor, 1.5px strokeWidth
- [ ] Page background #F0E8DC with grain
- [ ] Cards #FFFAF5
- [ ] Sidebar #2D1F14

### Performance
- [ ] npm run build passes
- [ ] No new npm dependencies introduced
- [ ] count-up implemented without external library
- [ ] Grain texture is inline SVG data URI — no external file fetch

### Regression
- [ ] Logout behavior unchanged
- [ ] Branch switching unchanged
- [ ] All 4 report endpoints unchanged
- [ ] Manager/cashier pages unaffected
- [ ] Auth routing unaffected

---

## FINAL INSTRUCTION

When you have implemented every item on this checklist, run the following mental test:

Open the dashboard as if you are the Sina Sweets bakery owner at 7am.
You are checking your business before the morning rush begins.

Ask yourself:
1. Does the greeting make me feel like this system knows me? (Yes = Fix 4 worked)
2. When I see Expenses are up 100%, does the color tell me to worry? (Red = Fix 1 worked)
3. Can I see every navigation option without scrolling? (Yes = Fix 3 worked)
4. Does the logo make me feel like I'm inside a Sina Sweets product? (Yes = Fix 5 worked)
5. When numbers load, do they count up with weight and authority? (Yes = Upgrade 3 worked)
6. Can I search for "reports" and navigate there without scrolling? (Yes = Upgrade 2 worked)

If all six answers are yes — you have built a 10/10 dashboard.
If any answer is no — find the gap and close it before committing.

The goal is not impressive code.
The goal is a dashboard that a bakery owner opens every morning and trusts completely.