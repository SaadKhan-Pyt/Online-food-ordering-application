import React, { useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { CartItem, Restaurant, Order } from "./types";
import { MapPin, CreditCard, Clock, CheckCircle2, ArrowLeft, ShieldCheck } from "lucide-react";

interface CheckoutProps {
  cartItems: CartItem[];
  restaurants: Restaurant[];
  onOrderPlaced: (order: Order) => void;
  onGoBackToCart: () => void;
}

export const Checkout: React.FC<CheckoutProps> = ({
  cartItems,
  restaurants,
  onOrderPlaced,
  onGoBackToCart
}) => {
  const { user, token, updateProfile } = useAuth();

  // Screen layout: "checkout" | "success"
  const [step, setStep] = useState<"form" | "submitting" | "success">("form");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  // Payment Method State: "Card" | "COD"
  const [paymentMethod, setPaymentMethod] = useState<"Card" | "COD">("Card");

  // Profile / Address state
  const [deliveryAddress, setDeliveryAddress] = useState<string>(user?.address || "");
  const [phoneContact, setPhoneContact] = useState<string>(user?.phone || "");
  const [addressSaved, setAddressSaved] = useState<boolean>(!!user?.address);

  // Credit Card state for mock submissions
  const [cardNumber, setCardNumber] = useState<string>("");
  const [cardExpiry, setCardExpiry] = useState<string>("");
  const [cardCvc, setCardCvc] = useState<string>("");
  const [cardHolder, setCardHolder] = useState<string>("");

  // Error/validation feedback states
  const [localErr, setLocalErr] = useState<string | null>(null);

  // Sync profile details upon load
  useEffect(() => {
    if (user) {
      if (!deliveryAddress && user.address) setDeliveryAddress(user.address);
      if (!phoneContact && user.phone) setPhoneContact(user.phone);
      if (user.address) setAddressSaved(true);
    }
  }, [user]);

  // Identify participating restaurant from cart items
  const activeRestaurantId = cartItems[0]?.menuItem?.restaurantId;
  const activeRestaurant = restaurants.find(r => r.id === activeRestaurantId);

  // Calculation blocks
  const subtotal = cartItems.reduce((acc, item) => acc + item.menuItem.price * item.quantity, 0);
  const deliveryFee = 3.99;
  const serviceFee = subtotal * 0.05;
  const grandTotal = subtotal + deliveryFee + serviceFee;

  const handleUpdateAddressAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);

    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 8) {
      setLocalErr("Please supply a complete physical street address (include Bldg, Apt or Suite).");
      return;
    }

    const success = await updateProfile(deliveryAddress.trim(), phoneContact.trim());
    if (success) {
      setAddressSaved(true);
    } else {
      setLocalErr("Failed synchronizing settings with authorization database.");
    }
  };

  const handlePlaceOrderAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);

    // Explicit validation rules
    if (!addressSaved || !deliveryAddress.trim()) {
      setLocalErr("Please lock-in and verify your exact delivery address before submitting payments.");
      return;
    }

    let cleanedCardNum = "";
    if (paymentMethod === "Card") {
      if (!cardNumber || !cardExpiry || !cardCvc || !cardHolder) {
        setLocalErr("All credit card parameters must be completely filled out.");
        return;
      }

      cleanedCardNum = cardNumber.replace(/\s/g, "");
      if (cleanedCardNum.length < 16 || isNaN(Number(cleanedCardNum))) {
        setLocalErr("Please input a valid 16-digit payment card number.");
        return;
      }

      if (!cardExpiry.includes("/")) {
        setLocalErr("Please supply the expiry threshold in MM/YY syntax.");
        return;
      }

      if (cardCvc.length < 3 || isNaN(Number(cardCvc))) {
        setLocalErr("Supply a valid 3-4 digit Security Code (CVC).");
        return;
      }
    }

    // Set stage to submitting to show processing delay
    setStep("submitting");

    try {
      // 1. Submit Order to finalizer API
      const responseOrder = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          restaurantId: activeRestaurantId,
          deliveryAddress: deliveryAddress.trim(),
          paymentMethod: paymentMethod
        })
      });

      const orderData = await responseOrder.json();
      if (!responseOrder.ok) {
        throw new Error(orderData.error || "Failed registering order records.");
      }

      if (paymentMethod === "Card") {
        // 2. Submit payment information payload to security endpoint
        const responsePay = await fetch(`/api/orders/${orderData.id}/pay`, {
          method: "POST",
          headers: {
            "Authorization": `Token ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            cardNumber: cleanedCardNum,
            cardExpiry,
            cardCvc
          })
        });

        const payData = await responsePay.json();
        if (!responsePay.ok) {
          throw new Error(payData.error || "Credit verification failed.");
        }

        // Successful placement and authorization clearance!
        setCreatedOrder(payData.order);
      } else {
        // Cash on Delivery skips payments gateway authorization, order starts as Unpaid (COD)
        setCreatedOrder({ ...orderData, paymentMethod: "COD" });
      }
      setStep("success");
    } catch (err: any) {
      setLocalErr(err.message || "An exception blocked network finalization.");
      setStep("form");
    }
  };

  if (step === "submitting") {
    return (
      <div className="checkout-loading-screen animate-pulse" id="checkout_processing_view">
        <div className="processing-widget">
          <Clock size={48} className="spin-indicator accent-color" />
          <h3>Processing Order...</h3>
          <p className="loading-note">Contacting servers, confirming stock and scheduling your delivery runner...</p>
        </div>
      </div>
    );
  }

  if (step === "success" && createdOrder) {
    return (
      <div className="success-outer-panel fade-in" id="checkout_success_panel">
        <div className="success-badge-card">
          <CheckCircle2 size={64} className="success-check-icon animate-bounce" />
          <h2>Order Received Successfully!</h2>
          <p className="success-subtitle">Order Reference ID: <strong className="id-highlight">{createdOrder.id}</strong></p>
          <div className="delivery-snapshot-box">
            <p><strong>Deliver to:</strong> {createdOrder.deliveryAddress}</p>
            <p><strong>Restaurant partner:</strong> {createdOrder.restaurantName}</p>
            <p><strong>Transaction Aggregate:</strong> PKR {createdOrder.totalPrice.toFixed(2)} [{createdOrder.paymentMethod === "COD" ? "Cash on Delivery" : "Paid via Card"}]</p>
          </div>
          <p className="process-guide">Our kitchen has accepted your request, preheated the stove, and started prepping your ingredients. Review live milestones on the order tracker.</p>
          <button className="goto-tracking-action" onClick={() => onOrderPlaced(createdOrder)}>
            Track order status
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-form-viewport fade-in" id="checkout_form_viewport">
      <div className="checkout-nav-bar">
        <button className="back-flat-btn" onClick={onGoBackToCart}>
          <ArrowLeft size={16} /> <span>Modify Cart Items</span>
        </button>
        <h2>Final Checkout Details</h2>
      </div>

      {localErr && (
        <div className="error-banner animate-fade-in" id="checkout_form_error">
          <p>{localErr}</p>
        </div>
      )}

      <div className="checkout-grid-layout">
        {/* Left column forms: Address and Payments */}
        <div className="checkout-details-column">
          {/* Section 1: Address and Contact information */}
          <div className="checkout-tile-section">
            <div className="tile-header">
              <span className="step-num">1</span>
              <h4>Configure Delivery Coordinates</h4>
            </div>

            {!addressSaved ? (
              <form className="address-set-form" onSubmit={handleUpdateAddressAction} id="address_config_form">
                <p className="form-info-tip">Please tell us exactly where to deliver your food on campus or at home in Lahore.</p>
                <div className="form-row">
                  <div className="form-item wide">
                    <label htmlFor="chk_address">Detailed Street Address *</label>
                    <input
                      id="chk_address"
                      type="text"
                      placeholder="e.g. House 42, Sector Y, DHA Phase 3, Lahore"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-item">
                    <label htmlFor="chk_phone">Callback Phone Number</label>
                    <input
                      id="chk_phone"
                      type="tel"
                      placeholder="e.g. +92 300 1234567"
                      value={phoneContact}
                      onChange={(e) => setPhoneContact(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" className="save-address-btn" id="save_address_btn">
                  Lock & Record Location
                </button>
              </form>
            ) : (
              <div className="address-locked-box" id="address_locked_view">
                <div className="address-details-view">
                  <MapPin size={22} className="accent-color" />
                  <div className="text-bloc">
                    <h5>Address Confirmed</h5>
                    <p className="saved-addr">{deliveryAddress}</p>
                    {phoneContact && <p className="saved-tel">Tel: {phoneContact}</p>}
                  </div>
                </div>
                <button className="edit-addr-anchor" onClick={() => setAddressSaved(false)} id="edit_address_btn">
                  Change Address
                </button>
              </div>
            )}
          </div>

          {/* Section 2: Mock Payment fields */}
          <div className={`checkout-tile-section payment-block ${!addressSaved ? "disabled" : ""}`}>
            <div className="tile-header">
              <span className="step-num">2</span>
              <h4>Select Payment Method</h4>
            </div>

            {!addressSaved && (
              <div className="blocker-overlay-message">
                <p>Register your delivery address above to unlock payment options.</p>
              </div>
            )}

            {addressSaved && (
              <div className="flex gap-4 mb-6">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("Card")}
                  className={`flex-1 py-3 px-4 rounded-xl border font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    paymentMethod === "Card"
                      ? "bg-[var(--primary-color)] text-white border-[var(--primary-color)]"
                      : "bg-gray-900 text-gray-400 border-gray-800 hover:text-gray-300"
                  }`}
                >
                  <CreditCard size={18} />
                  <span>Pay via Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`flex-1 py-3 px-4 rounded-xl border font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    paymentMethod === "COD"
                      ? "bg-[var(--primary-color)] text-white border-[var(--primary-color)]"
                      : "bg-gray-900 text-gray-400 border-gray-800 hover:text-gray-300"
                  }`}
                >
                  <Clock size={18} />
                  <span>Cash on Delivery</span>
                </button>
              </div>
            )}

            {paymentMethod === "Card" ? (
              <form className="payment-credit-form" onSubmit={handlePlaceOrderAndPay} id="credit_payment_form">
                <div className="security-certification-badge">
                  <ShieldCheck size={16} className="secure-icon" />
                  <span>Simulated Secure Payment Gateway Connection</span>
                </div>

                <div className="card-input-item">
                  <label htmlFor="card_name">Name on Card *</label>
                  <input
                    id="card_name"
                    type="text"
                    placeholder="e.g. Alexis Vance"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    disabled={!addressSaved}
                    required
                  />
                </div>

                <div className="card-input-item">
                  <label htmlFor="card_number">Card Number *</label>
                  <div className="credit-input-overlay">
                    <CreditCard size={18} className="credit-overlay-icon" />
                    <input
                      id="card_number"
                      type="text"
                      maxLength={19} // Supports card spaces formatting
                      placeholder="1111 2222 3333 4444"
                      value={cardNumber}
                      onChange={(e) => {
                        // Simple regex formatting to add spaces automatically for visual luxury
                        const value = e.target.value.replace(/\D/g, "");
                        const formatted = value.match(/.{1,4}/g)?.join(" ") || "";
                        setCardNumber(formatted);
                      }}
                      disabled={!addressSaved}
                      required
                    />
                  </div>
                </div>

                <div className="card-input-double-row">
                  <div className="card-input-item">
                    <label htmlFor="card_expiry">Expiry-Date *</label>
                    <input
                      id="card_expiry"
                      type="text"
                      maxLength={5}
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        if (val.length >= 2) {
                          setCardExpiry(`${val.slice(0, 2)}/${val.slice(2, 4)}`);
                        } else {
                          setCardExpiry(val);
                        }
                      }}
                      disabled={!addressSaved}
                      required
                    />
                  </div>
                  <div className="card-input-item">
                    <label htmlFor="card_cvc">Security Code (CVC) *</label>
                    <input
                      id="card_cvc"
                      type="password"
                      maxLength={4}
                      placeholder="123"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, ""))}
                      disabled={!addressSaved}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="finalize-order-pay-btn"
                  disabled={!addressSaved}
                  id="finalize_pay_btn"
                >
                  <span>Authorize & Pay PKR {(grandTotal).toFixed(2)}</span>
                </button>
              </form>
            ) : (
              <div className="cod-info-box p-6 bg-gray-900 border border-gray-800 rounded-xl" id="cod_info_panel">
                <ShieldCheck size={28} className="text-[var(--primary-color)] mb-3" />
                <h5 className="font-bold text-white mb-1">Cash on Delivery Confirmed</h5>
                <p className="text-gray-400 text-xs leading-relaxed mb-4">
                  Pay with exact cash directly to our rider upon hand-off at your door! No card required.
                </p>
                <button
                  onClick={handlePlaceOrderAndPay}
                  className="w-full py-3 rounded-lg bg-[var(--primary-color)] text-white hover:bg-opacity-95 font-semibold text-sm transition"
                  id="finalize_cod_btn"
                >
                  Place Cash on Delivery Order (PKR {(grandTotal).toFixed(2)})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right column order invoice overview */}
        <div className="checkout-invoice-column">
          <div className="invoice-sticky-card">
            <h4>Bag Summary</h4>
            {activeRestaurant && (
              <div className="invoice-vendor">
                <p className="pre-label">Ordering from:</p>
                <h5>{activeRestaurant.name}</h5>
                <p className="address-lbl">{activeRestaurant.address}</p>
              </div>
            )}

            <div className="invoice-scroll-rows" id="checkout_invoice_items_list">
              {cartItems.map((item) => (
                <div key={item.id} className="invoice-row-item">
                  <div className="invoice-row-desc">
                    <span className="qty-mult">{item.quantity}x</span>
                    <span className="item-txt">{item.menuItem.name}</span>
                  </div>
                  <span className="item-price">PKR {(item.menuItem.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="billing-receipt invoice">
              <div className="bill-row">
                <span>Items Subtotal</span>
                <span>PKR {subtotal.toFixed(2)}</span>
              </div>
              <div className="bill-row">
                <span>Delivery Service Fee</span>
                <span>PKR {deliveryFee.toFixed(2)}</span>
              </div>
              <div className="bill-row">
                <span>Packaging & tax aggregates</span>
                <span>PKR {serviceFee.toFixed(2)}</span>
              </div>
              <hr className="receipt-divider" />
              <div className="bill-row grand-total">
                <span>Total charged</span>
                <span>PKR {grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
