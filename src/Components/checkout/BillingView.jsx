import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { downloadInvoicePdf, formatCurrency, formatInvoiceDate } from '../utils/invoiceUtils';
import './Checkout.css';

const BillingView = ({ invoice, onPaymentSuccess, onBackToCart }) => {
  const { user, allUsers } = useAuth();
  const { clearCart, products } = useData();
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState('Review your billing details before completing payment.');
  const [error, setError] = useState('');

  const items = useMemo(() => invoice?.items || [], [invoice]);

  useEffect(() => {
    setError('');
    setStatus('Review your billing details before completing payment.');
    setProcessing(false);
  }, [invoice?.invoiceNo]);

  const handleDownload = () => {
    if (!invoice) return;
    downloadInvoicePdf(invoice);
  };

  const handlePayment = () => {
    if (!invoice || !user) return;
    setProcessing(true);
    setError('');
    setStatus('Processing payment...');

    setTimeout(() => {
      try {
        clearCart(user.id);
        const completedInvoice = {
          ...invoice,
          paidAt: new Date().toISOString(),
        };
        
        // Create and store transactions
        // Group items by farmer to create separate transactions for each farmer
        const itemsByFarmer = {};
        
        items.forEach(item => {
          const product = products.find(p => p.id === item.productId);
          const farmerUser = product ? allUsers.find(u => u.id === product.ownerId) : null;
          const farmerEmail = farmerUser?.email || 'unknown@example.com';
          
          if (!itemsByFarmer[farmerEmail]) {
            itemsByFarmer[farmerEmail] = {
              farmerEmail,
              farmerName: farmerUser?.name || 'Unknown Farmer',
              items: []
            };
          }
          
          itemsByFarmer[farmerEmail].items.push({
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            price: item.price
          });
        });
        
        // Create a transaction for each farmer
        const existingTransactions = JSON.parse(localStorage.getItem('transactions') || '[]');
        const timestamp = Date.now();
        const invoiceId = invoice.invoiceNo || `INV_${timestamp}`;
        
        Object.values(itemsByFarmer).forEach((farmerData, index) => {
          const transactionId = `TXN_${timestamp}_${index}`;
          const farmerTotal = farmerData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          
          const newTransaction = {
            transactionId,
            invoiceId,
            buyerEmail: user.email,
            buyerName: user.name,
            farmerEmail: farmerData.farmerEmail,
            farmerName: farmerData.farmerName,
            items: farmerData.items,
            total: farmerTotal,
            status: 'Completed',
            date: new Date().toISOString(),
            paymentMethod: 'Billing Dashboard'
          };
          
          existingTransactions.push(newTransaction);
        });
        
        // Store all transactions in localStorage
        localStorage.setItem('transactions', JSON.stringify(existingTransactions));
        
        setStatus('Purchase Successful!');
        onPaymentSuccess?.(completedInvoice);
      } catch (err) {
        setError('Payment failed. Please try again.');
        setProcessing(false);
        setStatus('We could not complete the payment.');
      }
    }, 1000);
  };

  if (!invoice) {
    return (
      <div className="checkout-wrapper">
        <div className="checkout-panel">
          <div className="empty-state">
            The billing session expired. Please return to your cart and try again.
          </div>
          <div className="checkout-actions" style={{ justifyContent: 'center', marginTop: 24 }}>
            <button className="checkout-button primary" type="button" onClick={onBackToCart}>
              Return to Cart
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-wrapper">
      <div className="checkout-panel">
        <div className="checkout-header">
          <h2>Billing Summary</h2>
          <span>Invoice {invoice.invoiceNo} · {formatInvoiceDate(invoice.date)}</span>
        </div>

        <table className="checkout-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={`${item.productId}-${item.name}`}>
                <td>{item.name}</td>
                <td>₹{formatCurrency(item.price)}</td>
                <td>{item.quantity}</td>
                <td>₹{formatCurrency(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="checkout-footer" style={{ marginBottom: 12 }}>
          <div className="checkout-total">Total Amount: ₹{formatCurrency(invoice.totalAmount)}</div>
          <div className="checkout-actions">
            <button className="checkout-button secondary" type="button" onClick={handleDownload}>
              Download Invoice (Preview)
            </button>
            <button
              className="checkout-button primary"
              type="button"
              onClick={handlePayment}
              disabled={processing}
            >
              {processing ? 'Processing…' : 'Buy Now'}
            </button>
          </div>
        </div>

        <div className="checkout-status">
          {error ? <span style={{ color: '#f87171' }}>{error}</span> : status}
        </div>
      </div>
    </div>
  );
};

export default BillingView;


