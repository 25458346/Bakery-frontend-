# Sina Sweets Bakery Ops - System Documentation

> **Version:** Current State (Post Batch Tracking Implementation)  
> **Date:** February 2026  
> **Purpose:** Deep technical documentation of the implemented system

---

## 1. Architecture Overview

### 1.1 Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, Vite 7, Vanilla CSS |
| **Backend** | Node.js, Express.js |
| **Database** | PostgreSQL |
| **State Management** | React Context (Auth, Branch, Language) |
| **HTTP Client** | Axios |
| **Icons** | Inline SVG (no external icon libraries) |

### 1.2 Project Structure

```
bakery-ops-app/
├── client/                    # React frontend
│   ├── src/
│   │   ├── api/              # Axios configuration
│   │   ├── components/       # Reusable UI components
│   │   ├── context/          # Auth, Branch, Language contexts
│   │   ├── hooks/            # Custom React hooks
│   │   ├── pages/
│   │   │   ├── admin/        # Admin dashboard pages
│   │   │   ├── manager/      # Manager operational pages
│   │   │   └── cashier/      # Cashier POS pages
│   │   └── utils/            # Utilities (offlineQueue, etc.)
├── server/                    # Express backend
│   ├── routes/               # API route handlers
│   ├── middleware/           # Auth, validation middleware
│   └── db.js                 # Database connection & query helper
└── database/
    └── schema.sql            # Complete PostgreSQL schema
```

---

## 2. Authentication & Authorization

### 2.1 Role-Based Access Control (RBAC)

| Role | Permissions |
|------|-------------|
| **admin** | Full system access, all dashboards, user management |
| **manager** | Inventory management, batch sending, product viewing |
| **cashier** | Sales processing, sales history viewing |

### 2.2 JWT Authentication Flow

1. User logs in → receives JWT token + refresh token
2. Token stored in `localStorage`
3. Axios interceptors attach token to requests
4. Protected routes verify role via `ProtectedRoute` component
5. `AuthContext` provides user state globally

### 2.3 Protected Route Implementation

```jsx
<ProtectedRoute roles={['admin']}>
  <Component />
</ProtectedRoute>
```

---

## 3. Database Schema

### 3.1 Core Entities

| Table | Purpose |
|-------|---------|
| `users` | System users with roles (admin/manager/cashier) |
| `locations` | Bakery branches/locations |
| `categories` | Product categorization (Bread, Pastry, etc.) |
| `products` | Product catalog with pricing |
| `inventory` | Current stock levels per location |
| `inventory_batches` | Manager-submitted batch records |
| `batch_items` | Individual items within a batch |
| `sales` | Sales transactions |
| `sale_items` | Products within a sale |
| `expenses` | Operational expenses |
| `staff_payments` | Payroll records |
| `activity_log` | Audit trail of user actions |
| `notifications` | System notifications |

### 3.2 Batch Tracking Schema (Implemented)

```sql
-- Batch header record
CREATE TABLE inventory_batches (
    id SERIAL PRIMARY KEY,
    location_id INTEGER REFERENCES locations(id),
    created_by INTEGER REFERENCES users(id),
    batch_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'sent',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Individual batch line items
CREATE TABLE batch_items (
    id SERIAL PRIMARY KEY,
    batch_id INTEGER REFERENCES inventory_batches(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    quantity INTEGER NOT NULL,
    source VARCHAR(20) CHECK (source IN ('baked', 'purchased')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 3.3 Key Relationships

- **Batch → User**: `created_by` links to `users.id` (tracks who sent the batch)
- **Batch → Location**: `location_id` links to `locations.id`
- **Batch Item → Product**: `product_id` links to `products.id`
- **Batch Item → Category**: Via `products.category_id` → `categories.id`

---

## 4. Frontend Architecture

### 4.1 Page Structure by Role

#### Admin Pages (`/pages/admin/`)

| Page | Route | Purpose |
|------|-------|---------|
| Dashboard | `/admin/dashboard` | KPI overview, charts, summary stats |
| Products | `/admin/products` | CRUD operations on products |
| Inventory | `/admin/inventory` | Stock levels across locations |
| **Batch Tracking** | `/admin/batches` | **NEW: Monitor manager batches with analytics** |
| Sales | `/admin/sales` | Sales records and history |
| Expenses | `/admin/expenses` | Expense tracking |
| Staff Payments | `/admin/staff-payments` | Payroll management |
| Reports | `/admin/reports` | Financial and operational reports |
| Sync Queue | `/admin/sync` | Offline sync status |
| Team | `/admin/team` | User and branch management |

#### Manager Pages (`/pages/manager/`)

| Page | Route | Purpose |
|------|-------|---------|
| Inventory | `/manager/inventory` | Send batches, update stock |
| Batches | `/manager/batches` | View own batch history |
| **Products** | `/manager/products` | **NEW: View products and stock levels** |

#### Cashier Pages (`/pages/cashier/`)

| Page | Route | Purpose |
|------|-------|---------|
| Sales | `/cashier/sales` | POS interface, process sales |
| History | `/cashier/history` | View past sales |

### 4.2 Shared Styling System

**CSS Variables** (defined in component styles):

```css
:root {
  --color-brand: #f4a261;        /* Warm orange */
  --color-success: #2a9d8f;      /* Teal */
  --color-warning: #e9c46a;      /* Yellow */
  --color-danger: #e76f51;       /* Coral red */
  --color-text-primary: #2d1f14;
  --color-text-secondary: #5c4a3d;
  --color-card-bg: #ffffff;
  --color-card-border: rgba(244, 162, 97, 0.15);
  --font-heading: 'Merriweather', serif;
  --font-ui: 'Inter', sans-serif;
  --radius-md: 8px;
  --radius-lg: 12px;
}
```

### 4.3 Icon System

All icons are **inline SVG components** - no external icon libraries:

```jsx
// Example: Search icon
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" {...STROKE_ICON_PROPS}>
      <circle cx="7" cy="7" r="5" />
      <path d="M11 11l3 3" />
    </svg>
  );
}
```

---

## 5. API Structure

### 5.1 Route Organization (`/server/routes/`)

| Route File | Base Path | Purpose |
|------------|-----------|---------|
| `auth.js` | `/api/auth` | Login, logout, token refresh |
| `users.js` | `/api/users` | User CRUD, role management |
| `products.js` | `/api/products` | Product management |
| `categories.js` | `/api/categories` | Category management |
| `inventory.js` | `/api/inventory` | Stock + batch operations |
| `sales.js` | `/api/sales` | Sales processing |
| `expenses.js` | `/api/expenses` | Expense tracking |
| `reports.js` | `/api/reports` | Analytics and reports |
| `notifications.js` | `/api/notifications` | Notification system |

### 5.2 Batch API Endpoints

| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|---------------|
| POST | `/api/inventory/batches` | Create new batch | Manager/Admin |
| GET | `/api/inventory/batches` | List batches (summary) | Any authenticated |
| GET | `/api/inventory/batches/:id` | Batch details with items | Any authenticated |

### 5.3 Batch Creation Payload

```json
{
  "items": [
    { "product_id": 1, "quantity": 50, "source": "baked" },
    { "product_id": 2, "quantity": 30, "source": "purchased" }
  ],
  "notes": "Morning production batch"
}
```

---

## 6. Key Features Implemented

### 6.1 Batch Tracking System (New Implementation)

**For Managers:**
- Send batches via `/manager/inventory`
- Track batch status (pending → sent → received)
- View own batch history at `/manager/batches`
- Each batch records: batch ID, date, status, created by, items with quantities

**For Admins:**
- Monitor ALL manager batches at `/admin/batches`
- View batch analytics: total batches, baked vs purchased breakdown
- Production intelligence by category
- Drill-down to batch details with product names and categories
- Filter by date range (today/week/month/all)

**Data Tracked:**
- Batch ID (auto-generated)
- Date (timestamp of creation)
- Status (sent/received/pending)
- Created By (username from users table)
- Product (from products table)
- Category (via product.category_id)
- Amount/Quantity (per item in batch_items)
- Source (baked in-house vs purchased externally)

### 6.2 Offline Support

- `offlineQueue` utility for queuing operations when offline
- `useOfflineSync` hook for automatic sync when connection restored
- Idempotency keys to prevent duplicate operations
- `sync_queue` table in database for server-side tracking

### 6.3 Multi-Branch Support

- `locations` table for branch data
- `user_locations` junction table for user-branch assignments
- `location_id` foreign key on inventory, batches, sales
- Location selector in UI for context switching

### 6.4 Activity Logging

All key actions logged to `activity_log`:
- User logins
- Batch creations
- Inventory updates
- Sales processed
- Product modifications

---

## 7. Manager Products Page

**New Implementation:** File `@/client/src/pages/manager/Products.jsx`

**Features:**
- View-only access to product catalog
- Current stock levels displayed per product
- Search by product name
- Filter by category
- Stats cards: Total, In Stock, Low Stock, Out of Stock

**Why View-Only:**
- Managers don't create products (admin responsibility)
- Managers need visibility for batch planning
- Stock levels help managers know what to bake/purchase

---

## 8. Admin Batch Tracking Dashboard

**New Implementation:** File `@/client/src/pages/admin/BatchTracking.jsx`

**Components:**

### 8.1 Stats Section
- Total Batches count
- Total Items across all batches
- Baked Items count (with flame icon)
- Purchased Items count (with cart icon)

### 8.2 Production Intelligence
- Cards showing production volume by category
- Breakdown: total | baked | purchased per category
- Sorted by volume (highest first)

### 8.3 Batches Table
- Columns: Batch ID, Date, Sent By, Items Count, Status, Actions
- Search: by batch ID or product name within batches
- Filter: All Time / Today / Last 7 Days / Last 30 Days

### 8.4 Batch Detail Modal
- Full batch metadata (ID, date, sender, notes)
- Table of items with:
  - Product name
  - Category badge
  - Quantity
  - Source indicator (baked/purchased with color coding)
- Total units summary

---

## 9. Security Implementation

### 9.1 Authentication
- JWT access tokens (15 min expiry)
- Refresh tokens for session continuity
- Password hashing with bcrypt

### 9.2 Authorization
- Route-level protection via `ProtectedRoute`
- API-level protection via `authorizeRoles` middleware
- Location scoping via `getTargetLocationId`

### 9.3 Data Integrity
- Foreign key constraints in database
- Transaction wrapping for batch operations
- Validation via `express-validator`

---

## 10. UI/UX Design System

### 10.1 Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-brand` | #f4a261 | Primary actions, highlights |
| `--color-success` | #2a9d8f | Success states, baked items |
| `--color-warning` | #e9c46a | Warnings, low stock |
| `--color-danger` | #e76f51 | Errors, out of stock |
| `--color-card-bg` | #ffffff | Card backgrounds |
| `--color-card-border` | #f4a26126 | Subtle borders |

### 10.2 Typography

- **Headings:** Merriweather (serif) - warm, bakery feel
- **UI Text:** Inter (sans-serif) - clean, readable

### 10.3 Component Patterns

- **Cards:** White bg, subtle orange border, rounded corners
- **Buttons:** Filled primary, outlined secondary
- **Tables:** Clean rows, hover effects, status pills
- **Status Pills:** Colored backgrounds with text labels

---

## 11. Recent Changes Log

| Date | Change | Files |
|------|--------|-------|
| Feb 2026 | Created Manager Products page | `pages/manager/Products.jsx` |
| Feb 2026 | Created Admin Batch Tracking | `pages/admin/BatchTracking.jsx` |
| Feb 2026 | Added batch tracking route | `App.jsx`, `Layout.jsx` |
| Feb 2026 | Fixed Admin Products permissions | `pages/admin/Products.jsx` |
| Feb 2026 | Enhanced Manager UI | `Manager.css`, `Batches.jsx`, `Inventory.jsx` |
| Feb 2026 | Enhanced Cashier UI | `Sales.css`, `Sales.jsx` |

---

## 12. Navigation Reference

### Admin Navigation
```
Dashboard → Products → Inventory → Batch Tracking → Sales → 
Expenses → Staff Payments → Reports → Notifications → 
Sync Queue → Staff Management
```

### Manager Navigation
```
Inventory → Batches → Products → Notifications
```

### Cashier Navigation
```
New Sale → Sales History
```

---

*Document maintained alongside codebase. For implementation details, refer to source files and inline comments.*
