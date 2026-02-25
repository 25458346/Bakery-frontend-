import { useState, useEffect, useRef } from 'react';
import api from '../../api/axios';
import { Plus, Minus, ShoppingCart, Trash2, Search, Check, X, Package, Globe, Wifi, WifiOff, Clock, CloudOff, CloudLightning, RefreshCw } from 'lucide-react';
import './Sales.css';
import { enqueueOperation, getQueueSize, flushQueue } from '../../utils/offlineQueue';
import { useLanguage } from '../../context/LanguageContext';

const formatETB = (value) => `ETB ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

const translations = {
  en: {
    newSale: 'New Sale',
    payment: 'Payment',
    order: 'Order',
    dineIn: 'Dine-in',
    preOrder: 'Pre-order',
    cash: 'Cash',
    mobile: 'Mobile',
    searchProducts: 'Search products...',
    cart: 'Cart',
    clearAll: 'Clear',
    tapToAdd: 'Tap products to add',
    total: 'Total',
    cancel: 'Cancel',
    complete: 'Complete',
    processing: 'Processing...',
    saleCompleted: 'Sale Completed!',
    receipt: 'Receipt #',
    newSaleBtn: 'New Sale',
    cancelSale: 'Cancel Sale?',
    clearItems: 'This will clear all items from the cart.',
    noKeepItems: 'No, Keep Items',
    yesCancel: 'Yes, Cancel',
    quickAdd: 'Quick Add',
    outOfStock: 'Out',
    inStock: 'in stock',
    all: 'All',
  },
  am: {
    newSale: 'አዲስ ሽራድ',
    payment: 'ክፍለገብእ',
    order: 'ትዕዛዝ',
    dineIn: 'ውስጥ አብር',
    preOrder: 'ቀድሞ ሽራድ',
    cash: 'ጥላ',
    mobile: 'ሞባይል',
    searchProducts: 'ምርት ፈልግ...',
    cart: 'ጋርታ',
    clearAll: 'ነጽ',
    tapToAdd: 'ምርት ጠቅ አርጅ',
    total: 'ጠሕር',
    cancel: 'ሰርዝ',
    complete: 'ፈፅም',
    processing: 'በማስኬድ...',
    saleCompleted: 'ሽራድ ተፈፅሟል!',
    receipt: 'ደረሰኝ #',
    newSaleBtn: 'አዲስ ሽራድ',
    cancelSale: 'ሽራድ ሰርዝ?',
    clearItems: 'ሁሉንም እቃዎች ከጋርታ ያጸዳል።',
    noKeepItems: 'አይደለም እቃዎችን ተቆይ',
    yesCancel: 'አዎ፣ ሰርዝ',
    quickAdd: 'ፈጥኖ ጨምር',
    outOfStock: 'ወጥቷል',
    inStock: 'በክምደት',
    all: 'ሁሉ',
  }
};

export default function Sales() {
  const { language } = useLanguage();
  const lang = language;
  const t = translations[lang];
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [orderStartedAt, setOrderStartedAt] = useState(Date.now());
  const [orderType, setOrderType] = useState('dine-in');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [showQuantityPopup, setShowQuantityPopup] = useState(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState('');
  const [processingSale, setProcessingSale] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSaleWasOffline, setLastSaleWasOffline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const searchRef = useRef(null);
  const longPressTimer = useRef(null);

  const handlePrintReceipt = () => {
    const printContent = `
      <div style="font-family: monospace; padding: 20px; max-width: 300px;">
        <h2 style="text-align: center; margin-bottom: 20px;">Sina Sweets</h2>
        <p style="text-align: center; margin-bottom: 10px;">Receipt: ${receiptNumber}</p>
        <p style="text-align: center; margin-bottom: 20px;">${new Date().toLocaleString()}</p>
        <hr style="margin: 10px 0;">
        ${cart.map(item => `
          <div style="display: flex; justify-content: space-between; margin: 5px 0;">
            <span>${item.name} x${item.quantity}</span>
            <span>ETB ${(item.price * item.quantity).toFixed(2)}</span>
          </div>
        `).join('')}
        <hr style="margin: 10px 0;">
        <div style="display: flex; justify-content: space-between; font-weight: bold;">
          <span>TOTAL</span>
          <span>ETB ${cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}</span>
        </div>
        <p style="text-align: center; margin-top: 20px;">Thank you for your purchase!</p>
      </div>
    `;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  const handleForceSync = async () => {
    if (isSyncing || !navigator.onLine) return;
    setIsSyncing(true);
    try {
      await flushQueue(api);
      const count = await getQueueSize();
      setPendingCount(count);
      if (count === 0) {
        fetchData();
      }
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const handleOnline = async () => {
      setIsOffline(false);
      if (pendingCount > 0) {
        await handleForceSync();
      }
    };
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    const updatePendingCount = async () => {
      try {
        const count = await getQueueSize();
        setPendingCount(count);
      } catch (e) { /* ignore */ }
    };
    updatePendingCount();
    const interval = setInterval(updatePendingCount, 5000);
    
    fetchData();
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  const fetchData = async () => {
    try {
      const [productsRes, categoriesRes, inventoryRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
        api.get('/inventory')
      ]);
      setProducts(productsRes.data || []);
      setCategories(categoriesRes.data || []);
      setInventory(inventoryRes.data || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  };

  const getStock = (productId) => {
    const item = inventory.find(i => Number(i.product_id) === Number(productId));
    return item ? Number(item.quantity) : 0;
  };

  const getStockStatus = (productId) => {
    const qty = getStock(productId);
    if (qty === 0) return 'out-of-stock';
    if (qty <= 5) return 'low-stock';
    return 'in-stock';
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || 
      String(product.category_id) === String(selectedCategory);
    return matchesSearch && matchesCategory;
  });

  const addToCart = (product, qty = 1) => {
    if (getStock(product.id) < qty) {
      return;
    }
    if (cart.length === 0) {
      setOrderStartedAt(Date.now());
    }
    const existing = cart.find(item => item.product_id === product.id);
    
    if (existing) {
      const newQty = existing.quantity + qty;
      if (getStock(product.id) < newQty) {
        return;
      }
      setCart(cart.map(item =>
        item.product_id === product.id
          ? { ...item, quantity: newQty }
          : item
      ));
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        price: product.price,
        quantity: qty
      }]);
    }
    setShowQuantityPopup(null);
  };

  const handleProductMouseDown = (product) => {
    if (getStock(product.id) === 0) return;
    longPressTimer.current = setTimeout(() => {
      setShowQuantityPopup(product);
    }, 400);
  };

  const handleProductMouseUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
  };

  const updateQuantity = (productId, change) => {
    const item = cart.find(i => i.product_id === productId);
    if (!item) return;
    
    const newQty = item.quantity + change;
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    if (getStock(productId) < newQty) {
      return;
    }
    setCart(cart.map(item => 
      item.product_id === productId ? { ...item, quantity: newQty } : item
    ));
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.product_id !== productId));
  };

  const clearCart = () => {
    if (cart.length > 0) {
      setShowCancelConfirm(true);
    }
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const handlePayment = async () => {
    if (cart.length === 0 || processingSale) {
      return;
    }

    setProcessingSale(true);
    setLoading(true);
    const currentIsOffline = !navigator.onLine;

    const saleItems = [...cart];
    const saleTotal = calculateTotal();
    
    try {
      const response = await api.post('/sales', {
        items: saleItems.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity
        })),
        payment_method: paymentMethod,
        order_type: orderType,
        cashier_timing_ms: Date.now() - orderStartedAt
      });

      setReceiptNumber(response.data.receipt_number);
      setLastSaleWasOffline(false);
      setShowSuccess(true);
      setCart([]);
      setOrderStartedAt(Date.now());
      
      // Update local inventory
      setInventory(prev => {
        const updated = [...prev];
        saleItems.forEach(item => {
          const idx = updated.findIndex(inv => Number(inv.product_id) === Number(item.product_id));
          if (idx !== -1) {
            updated[idx] = { ...updated[idx], quantity: (Number(updated[idx].quantity) || 0) - item.quantity };
          }
        });
        return updated;
      });
      
      setTimeout(() => {
        setShowSuccess(false);
        setReceiptNumber('');
      }, 5000);
    } catch (err) {
      if (!err.response) {
        // Offline mode - queue the sale
        const payload = {
          items: saleItems.map(item => ({ product_id: item.product_id, quantity: item.quantity, price: item.price })),
          payment_method: paymentMethod,
          order_type: orderType,
          cashier_timing_ms: Date.now() - orderStartedAt,
          total_amount: saleTotal,
          offline_queued_at: new Date().toISOString()
        };
        const idempotencyKey = `sale-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        
        await enqueueOperation({ url: '/sales', method: 'post', data: payload, idempotencyKey });
        
        // Update local inventory for offline sale too
        setInventory(prev => {
          const updated = [...prev];
          saleItems.forEach(item => {
            const idx = updated.findIndex(inv => Number(inv.product_id) === Number(item.product_id));
            if (idx !== -1) {
              updated[idx] = { ...updated[idx], quantity: (Number(updated[idx].quantity) || 0) - item.quantity };
            }
          });
          return updated;
        });
        
        setReceiptNumber('PENDING');
        setLastSaleWasOffline(true);
        setShowSuccess(true);
        setCart([]);
        setOrderStartedAt(Date.now());
        
        const count = await getQueueSize();
        setPendingCount(count);
        
        setTimeout(() => {
          setShowSuccess(false);
          setReceiptNumber('');
        }, 8000);
      } else {
        setMessage({ 
          type: 'danger', 
          text: err.response?.data?.error || 'Failed to process sale' 
        });
      }
    } finally {
      setLoading(false);
      setProcessingSale(false);
    }
  };

  const handleCancel = () => {
    setCart([]);
    setOrderStartedAt(Date.now());
    setShowCancelConfirm(false);
  };

  return (
    <div className="sales-page">
      <header className="cashier-header">
        <div className="cashier-header-left">
          <div>
            <h1 className="cashier-greeting">{t.newSale}</h1>
            <p className="cashier-subtitle">
              {isOffline ? (
                <span className="offline-text">Offline Mode - Sales will sync when online</span>
              ) : (
                'Select products to add to cart'
              )}
            </p>
          </div>
        </div>
        <div className="cashier-header-right">
          {(isOffline || pendingCount > 0) && (
            <div className="offline-indicator">
              {isOffline ? (
                <span className="offline-badge offline-badge--active">
                  <WifiOff size={14} />
                  Offline
                </span>
              ) : (
                <span className="offline-badge offline-badge--pending">
                  <CloudLightning size={14} />
                  {pendingCount} pending
                </span>
              )}
            </div>
          )}
          <button 
            className="lang-toggle"
            onClick={() => setLang(lang === 'en' ? 'am' : 'en')}
          >
            <Globe size={16} />
            {lang === 'en' ? 'EN' : 'አማ'}
          </button>
        </div>
      </header>
      {message && (
        <div className={`alert alert-${message.type} sales-alert`}>
          {message.text}
          <button onClick={() => setMessage(null)} className="alert-close">
            <X size={16} />
          </button>
        </div>
      )}

      {showSuccess && (
        <div className="success-overlay">
          <div className="success-content">
            <div className={`success-icon ${lastSaleWasOffline ? 'success-icon--offline' : ''}`}>
              {lastSaleWasOffline ? <Clock size={48} /> : <Check size={48} />}
            </div>
            <h3>{lastSaleWasOffline ? 'Sale Queued (Pending Sync)' : t.saleCompleted}</h3>
            <p className="receipt-number">
              {lastSaleWasOffline ? (
                <>Pending #{receiptNumber} • Will sync when online</>
              ) : (
                <>{t.receipt} {receiptNumber}</>
              )}
            </p>
            {lastSaleWasOffline && (
              <p className="offline-notice">
                <WifiOff size={14} /> Sale saved locally. Will sync automatically when connection is restored.
              </p>
            )}
            <button 
              className="btn btn-primary btn-lg"
              onClick={() => setShowSuccess(false)}
            >
              {t.newSaleBtn}
            </button>
            <button 
              className="btn btn-secondary btn-lg"
              onClick={handlePrintReceipt}
              style={{ marginTop: '0.5rem' }}
            >
              Print Receipt
            </button>
          </div>
        </div>
      )}

      {showCancelConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{t.cancelSale}</h3>
            <p>{t.clearItems}</p>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowCancelConfirm(false)}
              >
                {t.noKeepItems}
              </button>
              <button 
                className="btn btn-danger"
                onClick={handleCancel}
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="sales-controls-bar">
        <div className="header-controls">
          <div className="control-group">
            <label>{t.payment}</label>
            <select 
              value={paymentMethod} 
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="header-select"
            >
              <option value="cash">{t.cash}</option>
              <option value="mobile">{t.mobile}</option>
            </select>
          </div>
          
          <div className="control-group">
            <label>{t.order}</label>
            <select 
              value={orderType} 
              onChange={(e) => setOrderType(e.target.value)}
              className="header-select"
            >
              <option value="dine-in">{t.dineIn}</option>
              <option value="pre-order">{t.preOrder}</option>
            </select>
          </div>

          {pendingCount > 0 && navigator.onLine && (
            <button 
              className={`sync-button ${isSyncing ? 'syncing' : ''}`}
              onClick={handleForceSync}
              disabled={isSyncing}
              title="Sync pending sales"
            >
              <RefreshCw size={16} className={isSyncing ? 'spin' : ''} />
              {isSyncing ? 'Syncing...' : 'Sync'}
            </button>
          )}
          
          {pendingCount > 0 && (
            <span className="pending-badge" title={`${pendingCount} pending sales`}>
              {pendingCount}
            </span>
          )}
        </div>
      </div>

      <div className="category-tabs">
        <button
          className={`category-tab ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          {t.all}
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            className={`category-tab ${selectedCategory === String(cat.id) ? 'active' : ''}`}
            onClick={() => setSelectedCategory(String(cat.id))}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="sales-layout">
        <div className="products-section">
          <div className="search-bar">
            <Search size={20} />
            <input
              ref={searchRef}
              type="text"
              placeholder={t.searchProducts}
              className="input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="products-grid">
            {filteredProducts.map((product) => {
              const stock = getStock(product.id);
              const stockStatus = getStockStatus(product.id);
              const isOutOfStock = stock === 0;
              
              return (
                <div
                  key={product.id}
                  className={`product-card ${stockStatus}`}
                  onClick={() => !isOutOfStock && addToCart(product)}
                  onMouseDown={() => handleProductMouseDown(product)}
                  onMouseUp={handleProductMouseUp}
                  onMouseLeave={handleProductMouseUp}
                >
                  <div className={`stock-indicator ${stockStatus}`} />
                  {isOutOfStock && (
                    <div className="out-of-stock-badge">
                      <Package size={12} />
                      {t.outOfStock}
                    </div>
                  )}
                  <div className="product-name">{product.name}</div>
                  <div className="product-price">{formatETB(product.price)}</div>
                  <div className="product-stock">
                    {stock > 0 ? `${stock} ${t.inStock}` : t.outOfStock}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="cart-section">
          <div className="cart-card">
            <div className="cart-header">
              <div className="cart-title">
                <ShoppingCart size={20} />
                <span>{t.cart} ({cart.length})</span>
              </div>
              {cart.length > 0 && (
                <button className="clear-btn" onClick={clearCart}>
                  {t.clearAll}
                </button>
              )}
            </div>

            <div className="cart-items">
              {cart.length === 0 ? (
                <div className="empty-cart">
                  <ShoppingCart size={32} />
                  <p>{t.tapToAdd}</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product_id} className="cart-item">
                    <div className="cart-item-info">
                      <div className="cart-item-name">{item.name}</div>
                      <div className="cart-item-price">
                        {formatETB(item.price)} × {item.quantity}
                      </div>
                    </div>
                    <div className="cart-item-right">
                      <div className="cart-item-subtotal">
                        {formatETB(item.price * item.quantity)}
                      </div>
                      <div className="cart-item-actions">
                        <button
                          className="qty-btn"
                          onClick={() => updateQuantity(item.product_id, -1)}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="qty-value">{item.quantity}</span>
                        <button
                          className="qty-btn"
                          onClick={() => updateQuantity(item.product_id, 1)}
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          className="remove-btn"
                          onClick={() => removeFromCart(item.product_id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="cart-footer">
              <div className="cart-total">
                <span>{t.total}</span>
                <span className="total-amount">{formatETB(calculateTotal())}</span>
              </div>

              <div className="cart-actions">
                <button
                  className="btn btn-danger btn-cancel"
                  onClick={clearCart}
                  disabled={cart.length === 0 || processingSale}
                >
                  {t.cancel}
                </button>
                <button
                  className="btn btn-success btn-complete"
                  onClick={handlePayment}
                  disabled={loading || cart.length === 0 || processingSale}
                >
                  {processingSale ? t.processing : `${t.complete} ${formatETB(calculateTotal())}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showQuantityPopup && (
        <div className="quantity-popup-overlay" onClick={() => setShowQuantityPopup(null)}>
          <div className="quantity-popup" onClick={e => e.stopPropagation()}>
            <h4>{showQuantityPopup.name}</h4>
            <p>{t.quickAdd}</p>
            <div className="quantity-options">
              <button onClick={() => addToCart(showQuantityPopup, 3)}>+3</button>
              <button onClick={() => addToCart(showQuantityPopup, 6)}>+6</button>
              <button onClick={() => addToCart(showQuantityPopup, 12)}>+12</button>
            </div>
            <button className="btn btn-secondary" onClick={() => setShowQuantityPopup(null)}>
              {t.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
