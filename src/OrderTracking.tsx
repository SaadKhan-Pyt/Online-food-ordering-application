import React, { useEffect, useState } from "react";
import { Order } from "./types";
import { Clock, Truck, ChefHat, CheckSquare, RefreshCw, Calendar, MapPin, Hash } from "lucide-react";
import { ReviewRestaurant } from "./ReviewRestaurant";

interface OrderTrackingProps {
  token: string | null;
  activeOrderId: string | null;
  onNavigateToRestaurants: () => void;
}

export const OrderTracking: React.FC<OrderTrackingProps> = ({
  token,
  activeOrderId,
  onNavigateToRestaurants
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(activeOrderId);

  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [loadingReviews, setLoadingReviews] = useState<boolean>(false);

  const selectedOrder = orders.find(o => o.id === selectedOrderId);

  useEffect(() => {
    if (selectedOrderId && selectedOrder && selectedOrder.status === "Delivered") {
      fetchReviews(selectedOrder.restaurantId);
    } else {
      setReviewsList([]);
    }
  }, [selectedOrderId, orders]);

  const fetchReviews = async (restaurantId: string) => {
    setLoadingReviews(true);
    try {
      const response = await fetch(`/api/restaurants/${restaurantId}/reviews`);
      if (response.ok) {
        const data = await response.json();
        setReviewsList(data);
      }
    } catch (err) {
      console.warn("Failed fetching restaurant reviews:", err);
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchOrders();
      // Auto-poll to simulate real-time live GPS status updates every 10 seconds!
      const interval = setInterval(fetchOrders, 10000);
      return () => clearInterval(interval);
    }
  }, [token]);

  // Sync state if a new active ID arrives from checkout actions
  useEffect(() => {
    if (activeOrderId) {
      setSelectedOrderId(activeOrderId);
    }
  }, [activeOrderId]);

  const fetchOrders = async () => {
    try {
      const response = await fetch("/api/orders", {
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        }
      });
      if (!response.ok) {
        throw new Error("Unable to fetch delivery trackers list.");
      }
      const data = await response.json();
      setOrders(data);
      
      // Auto-select latest order placed if nothing is active or selected yet
      if (data.length > 0 && !selectedOrderId) {
        setSelectedOrderId(data[0].id);
      }
      setLoading(false);
    } catch (err: any) {
      setError(err.message || "Failed connecting to order APIs.");
      setLoading(false);
    }
  };

  // Status mapping to coordinate timeline nodes classes
  const statusIndices: Record<string, number> = {
    "Pending": 0,
    "Preparing": 1,
    "Out for Delivery": 2,
    "Delivered": 3
  };

  const getStatusIndex = (status: string) => {
    return statusIndices[status] !== undefined ? statusIndices[status] : 0;
  };

  return (
    <div className="tracking-viewport fade-in" id="tracking_viewport">
      <div className="tracking-page-header">
        <div className="title-block">
          <h2>Delivery Progress Trackers</h2>
          <p className="subtitle">Real-time GPS status milestones and full transaction receipts ledger.</p>
        </div>
        <button className="refresh-state-btn" onClick={fetchOrders} title="Force Status Check">
          <RefreshCw size={14} className="spin-on-click" />
          <span>Sync Status</span>
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <div className="loading-spinner-wrapper" id="tracking_loading">
          <div className="spinner"></div>
          <p>Scrutinizing live dispatch lines...</p>
        </div>
      ) : (
        <>
          {orders.length === 0 ? (
            <div className="no-trackers-splash animate-scale-up" id="no_orders_splash">
              <Clock size={40} className="muted-icon" />
              <h4>Order registry is currently blank</h4>
              <p>You haven't checked out any orders on this account yet. Fill your stomach first!</p>
              <button className="cta-action-btn" onClick={onNavigateToRestaurants}>
                Browse Food Catalog
              </button>
            </div>
          ) : (
            <div className="tracking-grid-flow">
              {/* Left Column: List of orders history */}
              <div className="orders-ledger-panel">
                <h4>Your Dispatch History</h4>
                <div className="orders-card-scroll" id="orders_timeline_list">
                  {orders.map((o) => {
                    const isSelected = o.id === selectedOrderId;
                    const dateFormatted = new Date(o.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    });

                    return (
                      <div
                        key={o.id}
                        className={`mini-order-ledger-item ${isSelected ? "selected" : ""}`}
                        id={`ledger_item_${o.id}`}
                        onClick={() => setSelectedOrderId(o.id)}
                      >
                        <div className="ledger-card-header">
                          <span className="order-num">
                            <Hash size={12} /> {o.id}
                          </span>
                          <span className={`status-badge ${o.status.toLowerCase().replace(/\s/g, "-")}`}>
                            {o.status}
                          </span>
                        </div>
                        <p className="ledger-vendor-name">{o.restaurantName}</p>
                        <div className="ledger-meta">
                          <span>PKR {o.totalPrice.toFixed(2)}</span>
                          <span>•</span>
                          <span>{dateFormatted}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Selected Order visual tracker timeline */}
              <div className="active-tracker-detail-panel" id="active_tracker_panel">
                {selectedOrder ? (
                  <div className="timeline-card select animate-scale-up">
                    <div className="timeline-card-header">
                      <div className="vendor-lbl">
                        <span className="pre">Delivery from</span>
                        <h3>{selectedOrder.restaurantName}</h3>
                      </div>
                      <div className="order-id-stamp">
                        <span>Order reference:</span>
                        <div className="badge-id">{selectedOrder.id}</div>
                      </div>
                    </div>

                    {/* Timeline Tracker Milestones */}
                    <div className="live-status-alert-box">
                      <p>
                        <strong>Active Status: </strong>
                        <span className={`status-text-highlight ${selectedOrder.status.toLowerCase().replace(/\s/g, "-")}`}>
                          {selectedOrder.status}
                        </span>
                      </p>
                      {selectedOrder.paymentStatus === "Paid" && selectedOrder.status !== "Delivered" && (
                        <p className="auto-poll-tip">Note: Status updates automatically every 20 seconds as culinary runners complete dispatch milestones.</p>
                      )}
                      {selectedOrder.paymentStatus === "Unpaid" && (
                        <p className="warning-note">Payment is outstanding for this item. Please follow prompt actions.</p>
                      )}
                    </div>

                    <div className="delivery-milestones-map" id="visual_milestones_map">
                      {/* Milestone State 1: Confirmed / Pending */}
                      <div className={`milestone-step ${getStatusIndex(selectedOrder.status) >= 0 ? "completed" : ""} ${selectedOrder.status === "Pending" ? "active" : ""}`}>
                        <div className="milestone-icon-container">
                          <CheckSquare size={18} />
                        </div>
                        <div className="milestone-content">
                          <h5>Order Placed</h5>
                          <p>Kitchen acknowledges request details.</p>
                        </div>
                      </div>

                      {/* Milestone State 2: Cooking */}
                      <div className={`milestone-step ${getStatusIndex(selectedOrder.status) >= 1 ? "completed" : ""} ${selectedOrder.status === "Preparing" ? "active" : ""}`}>
                        <div className="milestone-icon-container">
                          <ChefHat size={18} />
                        </div>
                        <div className="milestone-content">
                          <h5>Kitchen Prepping</h5>
                          <p>Delicate culinary assembly and baking in progress.</p>
                        </div>
                      </div>

                      {/* Milestone State 3: Dispatched */}
                      <div className={`milestone-step ${getStatusIndex(selectedOrder.status) >= 2 ? "completed" : ""} ${selectedOrder.status === "Out for Delivery" ? "active" : ""}`}>
                        <div className="milestone-icon-container">
                          <Truck size={18} />
                        </div>
                        <div className="milestone-content">
                          <h5>Out for Delivery</h5>
                          <p>Your runner is hasting toward your dropoff point.</p>
                        </div>
                      </div>

                      {/* Milestone State 4: Arrived */}
                      <div className={`milestone-step ${getStatusIndex(selectedOrder.status) >= 3 ? "completed" : ""} ${selectedOrder.status === "Delivered" ? "active" : ""}`}>
                        <div className="milestone-icon-container">
                          <CheckSquare size={18} />
                        </div>
                        <div className="milestone-content">
                          <h5>Meals Handed Off</h5>
                          <p>Enjoy your safely completed ordering process!</p>
                        </div>
                      </div>
                    </div>

                    <hr className="receipt-section-rule" />

                    {/* Snapshot attributes summary */}
                    <div className="tracking-summary-invoice">
                      <h4>Transaction Breakdown</h4>
                      <div className="purchased-items-lines">
                        {selectedOrder.items.map((item, idx) => (
                          <div key={idx} className="purchased-item-row">
                            <span className="qty-mult">{item.quantity}x</span>
                            <span className="name">{item.name}</span>
                            <span className="dots"></span>
                            <span className="price">PKR {(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="tracking-address-pin">
                        <MapPin size={16} className="location-pin" />
                        <div>
                          <strong>Dropoff Address:</strong>
                          <p className="addr-txt">{selectedOrder.deliveryAddress}</p>
                        </div>
                      </div>

                      <div className="tracking-total-aggregate">
                        <span>Invoice Grand Total Paid:</span>
                        <strong className="final-sum">PKR {selectedOrder.totalPrice.toFixed(2)}</strong>
                      </div>
                    </div>

                    {selectedOrder.status === "Delivered" && (
                      <>
                        <hr className="receipt-section-rule" />
                        
                        <div className="reviews-section-wrapper" style={{ padding: "0 1.5rem 1.5rem" }}>
                          {/* 1. Review Form */}
                          <div style={{ marginBottom: "1.5rem" }}>
                            <ReviewRestaurant
                              token={token}
                              restaurantId={selectedOrder.restaurantId}
                              restaurantName={selectedOrder.restaurantName}
                              onReviewSubmitted={() => fetchReviews(selectedOrder.restaurantId)}
                            />
                          </div>

                          {/* 2. Restaurant Reviews List */}
                          <div className="restaurant-comments-box">
                            <h4 style={{ margin: "0 0 1rem 0", color: "var(--white)", fontSize: "1.05rem", fontWeight: 600 }}>
                              Other Customer Feedbacks ({reviewsList.length})
                            </h4>

                            {loadingReviews ? (
                              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Loading store comments...</p>
                            ) : reviewsList.length === 0 ? (
                              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontStyle: "italic" }}>
                                No reviews on this restaurant yet. Be the first to rate your meal!
                              </p>
                            ) : (
                              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                                {reviewsList.map((rev) => (
                                  <div key={rev.id} style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", borderRadius: "8px", padding: "0.75rem" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                                      <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--white)" }}>{rev.username}</span>
                                      <div style={{ display: "flex", color: "#ffd166", fontSize: "0.8rem", gap: "0.1rem" }}>
                                        {Array.from({ length: 5 }).map((_, i) => (
                                          <span key={i}>{i < rev.rating ? "★" : "☆"}</span>
                                        ))}
                                      </div>
                                    </div>
                                    <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.4 }}>{rev.text}</p>
                                    <span style={{ fontSize: "0.7rem", color: "rgba(255,255,255, 0.3)", display: "block", marginTop: "0.5rem" }}>
                                      {new Date(rev.createdAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="timeline-card select empty">
                    <p>Select any past dispatch record from the ledger list to drill into tracking and invoices.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
