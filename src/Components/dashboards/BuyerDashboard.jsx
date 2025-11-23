import { useMemo, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import BuyerSearchBar from '../ui/BuyerSearchBar';
import ProductGrid from '../ui/ProductGrid';
import FloatingMiniCart from '../ui/FloatingMiniCart';
import ReviewPopup from '../ui/ReviewPopup';
import { createInvoiceFromItems } from '../utils/invoiceUtils';

const BuyerDashboard = ({ onBuyNowSingleItem, onOpenCart }) => {
  const { user, allUsers } = useAuth();
  const { products, reviews, addReview, addToCart, sendMessage } = useData();
  const [quantityById, setQuantityById] = useState({});
  const [filters, setFilters] = useState({ category: '', min: '', max: '', location: '' });
  const [search, setSearch] = useState({ query: '', by: 'all' });
  const [reviewProduct, setReviewProduct] = useState(null);
  const [showPurchases, setShowPurchases] = useState(false);
  const [purchases, setPurchases] = useState([]);

  const handleOrder = (product) => {
    if (!user) return;
    const rawQuantity = Number(quantityById[product.id] || 1);
    const quantity = rawQuantity > 0 ? rawQuantity : 1;
    const invoice = createInvoiceFromItems(
      [
        {
          productId: product.id,
          productName: product.name,
          price: product.price,
          quantity,
          productImage: product.imageDataUrl || null,
        },
      ],
      {
        buyerId: user.id,
        buyerName: user.name,
      }
    );
    setQuantityById((prev) => ({ ...prev, [product.id]: '' }));
    onBuyNowSingleItem?.(invoice);
  };

  const idToName = useMemo(() => Object.fromEntries((allUsers || []).map((u) => [u.id, u.name])), [allUsers]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const byText = String(search.query || '').toLowerCase();
      if (byText) {
        const matchesName = String(p.name || '').toLowerCase().includes(byText);
        const matchesCategory = String(p.category || '').toLowerCase().includes(byText);
        const farmerName = String(idToName[p.ownerId] || '').toLowerCase();
        const matchesFarmer = farmerName.includes(byText);
        const ok = search.by === 'name' ? matchesName : search.by === 'category' ? matchesCategory : search.by === 'farmer' ? matchesFarmer : (matchesName || matchesCategory || matchesFarmer);
        if (!ok) return false;
      }
      if (filters.category && String(p.category || '').toLowerCase().indexOf(filters.category.toLowerCase()) === -1) return false;
      if (filters.location && String(p.location || '').toLowerCase().indexOf(filters.location.toLowerCase()) === -1) return false;
      const price = Number(p.price || 0);
      if (filters.min && price < Number(filters.min)) return false;
      if (filters.max && price > Number(filters.max)) return false;
      return true;
    });
  }, [products, filters, search, idToName]);

  const handleAddToCart = (p) => {
    if (!user) return;
    const quantity = Math.max(1, Number(quantityById[p.id] || 1));
    addToCart(user.id, { productId: p.id, productName: p.name, price: p.price, quantity, addedAt: new Date().toISOString() });
  };

  const handleCheckout = () => {
    onOpenCart?.();
  };

  const handleReview = (product) => {
    setReviewProduct(product);
  };

  const handleSubmitReview = (reviewData) => {
    if (!user) return;
    addReview({
      productId: reviewData.productId,
      farmerId: reviewProduct.ownerId,
      buyerId: user.id,
      buyerName: user.name,
      rating: reviewData.rating,
      comment: reviewData.comment
    });
    setReviewProduct(null);
  };

  useEffect(() => {
    if (showPurchases && user) {
      const loadPurchases = () => {
        const allTx = JSON.parse(localStorage.getItem('transactions') || '[]');
        const myPurchases = allTx.filter(t => t.buyerEmail === user.email);
        setPurchases(myPurchases);
      };
      
      loadPurchases();
      
      // Refresh purchases periodically when popup is open
      const interval = setInterval(loadPurchases, 2000);
      return () => clearInterval(interval);
    }
  }, [showPurchases, user]);

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Marketplace</h2>
        {user && (
          <button
            onClick={() => setShowPurchases(true)}
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(90deg, #1fa751, #2ba8ff)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'transform 0.2s ease, box-shadow 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 4px 12px rgba(31, 167, 81, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            🧾 My Purchases
          </button>
        )}
      </div>
      <BuyerSearchBar value={search} onChange={setSearch} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        <input placeholder="Category" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} />
        <input placeholder="Location" value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} />
        <input placeholder="Min price" type="number" value={filters.min} onChange={(e) => setFilters({ ...filters, min: e.target.value })} />
        <input placeholder="Max price" type="number" value={filters.max} onChange={(e) => setFilters({ ...filters, max: e.target.value })} />
      </div>
      <ProductGrid
        products={filtered.map((p) => ({ ...p, ownerName: idToName[p.ownerId] || 'Unknown' }))}
        quantityById={quantityById}
        setQuantityById={setQuantityById}
        onAddToCart={handleAddToCart}
        onOrder={handleOrder}
        onMessage={(p) => user && sendMessage({ fromUserId: user.id, fromUserName: user.name, toUserId: p.ownerId, body: `Inquiry about ${p.name}` })}
        onReview={handleReview}
        isLoggedIn={!!user}
      />
      <FloatingMiniCart onCheckout={handleCheckout} />
      {user && (
        <div style={{ marginTop: 16 }}>
          <h3>Reviews</h3>
          {filtered.map((p) => (
            <div key={p.id} style={{ marginBottom: 8 }}>
              <em>{p.name}</em>
              <button style={{ marginLeft: 8 }} onClick={() => addReview({ productId: p.id, farmerId: p.ownerId, buyerId: user.id, rating: 5, comment: 'Great quality!' })}>Give 5★</button>
              <ul>
                {reviews.filter((r) => r.productId === p.id).map((r) => (
                  <li key={r.id}>{r.rating}★ — {r.comment}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      
      {/* Review Popup */}
      {reviewProduct && (
        <ReviewPopup
          product={reviewProduct}
          onClose={() => setReviewProduct(null)}
          onSubmit={handleSubmitReview}
        />
      )}

      {/* My Purchases Popup */}
      {showPurchases && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
          }}
          onClick={() => setShowPurchases(false)}
        >
          <div
            style={{
              background: '#111',
              color: '#fff',
              padding: '20px',
              borderRadius: '12px',
              boxShadow: '0 0 10px rgba(255,255,255,0.1)',
              width: '80%',
              maxWidth: '600px',
              maxHeight: '80vh',
              overflow: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ 
              marginTop: 0, 
              marginBottom: '20px',
              background: 'linear-gradient(90deg, rgb(0, 110, 255) 0%, rgb(39, 250, 2) 25%, rgb(0, 217, 255) 50%, rgb(127, 255, 16) 75%, rgb(30, 255, 0) 100%)',
              backgroundSize: '200% auto',
              color: 'transparent',
              backgroundClip: 'text',
              animation: 'textAnimate 10s cubic-bezier(0.25, 0.1, 0.25, 1) infinite'
            }}>
              My Purchases
            </h2>
            {purchases.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)', padding: '40px 0' }}>
                No purchases yet.
              </p>
            ) : (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}
                className="purchases-table"
              >
                <thead>
                  <tr style={{ background: 'rgba(94, 237, 58, 0.2)' }}>
                    <th style={{ 
                      color: '#5eed3a', 
                      padding: '12px', 
                      textAlign: 'left', 
                      fontWeight: 'bold',
                      fontSize: '14px'
                    }}>
                      Product
                    </th>
                    <th style={{ 
                      color: '#5eed3a', 
                      padding: '12px', 
                      textAlign: 'left', 
                      fontWeight: 'bold',
                      fontSize: '14px'
                    }}>
                      Qty
                    </th>
                    <th style={{ 
                      color: '#5eed3a', 
                      padding: '12px', 
                      textAlign: 'left', 
                      fontWeight: 'bold',
                      fontSize: '14px'
                    }}>
                      Total
                    </th>
                    <th style={{ 
                      color: '#5eed3a', 
                      padding: '12px', 
                      textAlign: 'left', 
                      fontWeight: 'bold',
                      fontSize: '14px'
                    }}>
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.map((p) => (
                    <tr
                      key={p.transactionId}
                      style={{
                        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
                      }}
                    >
                      <td style={{ padding: '12px', color: 'white' }}>
                        {p.items && p.items.length > 0 ? p.items[0].name : 'N/A'}
                      </td>
                      <td style={{ padding: '12px', color: 'rgba(255, 255, 255, 0.8)' }}>
                        {p.items && p.items.length > 0 ? p.items[0].quantity : 'N/A'}
                      </td>
                      <td style={{ padding: '12px', color: '#5eed3a', fontWeight: '600' }}>
                        ₹{Number(p.total || 0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '12px', color: 'rgba(255, 255, 255, 0.8)' }}>
                        {new Date(p.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <button
              className="close-btn"
              onClick={() => setShowPurchases(false)}
              style={{
                marginTop: '20px',
                background: 'linear-gradient(90deg, #1fa751, #2ba8ff)',
                color: 'white',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                width: '100%',
                fontSize: '14px',
                fontWeight: '600',
                transition: 'transform 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BuyerDashboard;


