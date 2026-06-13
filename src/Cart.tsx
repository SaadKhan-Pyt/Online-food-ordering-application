import React from "react";
import { CartItem } from "./types";
import { Trash2, ShoppingCart, ArrowRight, Minus, Plus, ChevronRight } from "lucide-react";

interface CartProps {
  cartItems: CartItem[];
  onUpdateQuantity: (menuItemId: string, quantity: number) => Promise<boolean>;
  onRemoveItem: (menuItemId: string) => Promise<boolean>;
  onClearCart: () => Promise<boolean>;
  onProceedToCheckout: () => void;
  onExploreMore: () => void;
}

export const Cart: React.FC<CartProps> = ({
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
  onExploreMore
}) => {
  // Compute subtotal aggregates
  const subtotal = cartItems.reduce((acc, item) => acc + item.menuItem.price * item.quantity, 0);
  const deliveryFee = subtotal > 0 ? 3.99 : 0.0;
  const serviceFeeMultiplier = 0.05; // 5% service fee
  const serviceFee = subtotal * serviceFeeMultiplier;
  const aggregatedTotal = subtotal + deliveryFee + serviceFee;

  return (
    <div className="cart-viewport fade-in" id="cart_viewport">
      <div className="section-title-outer">
        <h2>Your Shopping Cart</h2>
        <p className="subtitle">Assemble meals, alter counts, and wrap up your checkout sequence.</p>
      </div>

      {cartItems.length === 0 ? (
        <div className="empty-cart-splash animate-scale-up" id="empty_cart_splash">
          <div className="splash-icon-circle">
            <ShoppingCart size={42} className="muted-icon" />
          </div>
          <h4>Items are noticeably absent</h4>
          <p>You haven't stocked any meals yet. Browse the restaurant selections to load appetizing dishes.</p>
          <button className="cta-action-btn" onClick={onExploreMore}>
            Explore Restaurants
          </button>
        </div>
      ) : (
        <div className="cart-flow-split">
          {/* Active Cart Line Items Listing Panel */}
          <div className="cart-items-panel">
            <div className="panel-header-actions">
              <h4>Items in Cart ({cartItems.length})</h4>
              <button className="clear-all-text-btn" onClick={onClearCart} id="clear_cart_btn">
                <Trash2 size={14} /> <span>Empty Cart</span>
              </button>
            </div>

            <div className="items-scroll-list" id="cart_items_list">
              {cartItems.map((item) => (
                <div key={item.id} className="cart-line-item" id={`cart_line_${item.menuItemId}`}>
                  <div className="item-intro-column">
                    <span className="item-cat-badge">{item.menuItem.category}</span>
                    <h5>{item.menuItem.name}</h5>
                    <p className="item-price-unit">PKR {item.menuItem.price.toFixed(2)} each</p>
                  </div>

                  <div className="item-interactive-actions">
                    <div className="numeric-spinner">
                      <button
                        className="spin-btn"
                        onClick={() => onUpdateQuantity(item.menuItemId, item.quantity - 1)}
                        title="Decrement Quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="spin-value">{item.quantity}</span>
                      <button
                        className="spin-btn"
                        onClick={() => onUpdateQuantity(item.menuItemId, item.quantity + 1)}
                        title="Increment Quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="summation-and-delete">
                      <span className="line-item-total">
                        PKR {(item.menuItem.price * item.quantity).toFixed(2)}
                      </span>
                      <button
                        className="row-trash-btn"
                        onClick={() => onRemoveItem(item.menuItemId)}
                        title="Delete Item"
                        id={`delete_item_${item.menuItemId}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button className="continue-buying-btn" onClick={onExploreMore}>
              <span>+ Add more items from restaurants</span>
            </button>
          </div>

          {/* Checkout Cost Bill Sheet Panel */}
          <div className="cart-billing-panel">
            <h4>Billing Summary</h4>
            <div className="billing-receipt">
              <div className="bill-row">
                <span>Items Subtotal</span>
                <span>PKR {subtotal.toFixed(2)}</span>
              </div>
              <div className="bill-row">
                <span>Service Fee (5%)</span>
                <span>PKR {serviceFee.toFixed(2)}</span>
              </div>
              <div className="bill-row">
                <span>Standard Delivery Fee</span>
                <span>PKR {deliveryFee.toFixed(2)}</span>
              </div>
              <hr className="receipt-divider" />
              <div className="bill-row total">
                <span>Estimate Grand Total</span>
                <span id="cart_grand_total">PKR {aggregatedTotal.toFixed(2)}</span>
              </div>
            </div>

            <button className="checkout-trigger-btn" onClick={onProceedToCheckout} id="checkout_proceed_btn">
              <span>Proceed to Checkout</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
