import React, { useEffect, useState } from "react";
import { HashRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import { LoginRegister } from "./LoginRegister";
import { RestaurantList } from "./RestaurantList";
import { RestaurantMenu } from "./RestaurantMenu";
import { Cart } from "./Cart";
import { Checkout } from "./Checkout";
import { OrderTracking } from "./OrderTracking";
import { RestaurantOwnerDashboard } from "./RestaurantOwnerDashboard";
import { Restaurant, CartItem, Order, MenuItem } from "./types";
import { Utensils, ShoppingBag, User as UserIcon, Clock, LogOut, Loader2, ArrowRight, Store } from "lucide-react";
import "./styles.css";

// Sub-app content wrapper that resides within the AuthProvider
const AppContent: React.FC = () => {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Shared catalogs and cart states
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [loadingCart, setLoadingCart] = useState<boolean>(false);

  // Sync catalog database upon load
  useEffect(() => {
    fetchRestaurants();
  }, []);

  const syncGuestCart = async () => {
    const stored = localStorage.getItem("foodexpress_guest_cart");
    if (!stored) {
      fetchCart();
      return;
    }
    try {
      const parsed: CartItem[] = JSON.parse(stored);
      if (parsed.length > 0 && token) {
        setLoadingCart(true);
        for (const item of parsed) {
          await fetch("/api/cart", {
            method: "POST",
            headers: {
              "Authorization": `Token ${token}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ menuItemId: item.menuItemId, quantity: item.quantity })
          });
        }
      }
    } catch (e) {
      console.error("Failed merging guest cart:", e);
    } finally {
      localStorage.removeItem("foodexpress_guest_cart");
      fetchCart();
    }
  };

  // Synchronize cart state shifts, whenever login session states change
  useEffect(() => {
    if (token) {
      syncGuestCart();
    } else {
      const stored = localStorage.getItem("foodexpress_guest_cart");
      if (stored) {
        try {
          setCartItems(JSON.parse(stored));
        } catch (e) {
          setCartItems([]);
        }
      } else {
        setCartItems([]);
      }
    }
  }, [token]);

  const fetchRestaurants = async () => {
    try {
      const response = await fetch("/api/restaurants");
      if (response.ok) {
        const data = await response.json();
        setRestaurants(data);
      }
    } catch (err) {
      console.error("Failed fetching dining partners:", err);
    }
  };

  const fetchCart = async () => {
    if (!token) return;
    setLoadingCart(true);
    try {
      const response = await fetch("/api/cart", {
        headers: {
          "Authorization": `Token ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setCartItems(data);
      }
    } catch (err) {
      console.error("Failed syncing shopping bag:", err);
    } finally {
      setLoadingCart(false);
    }
  };

  // Cart operations to coordinate live badge states in menu item overlays
  const handleAddToCart = async (menuItemId: string, quantity: number, menuItem?: MenuItem): Promise<boolean> => {
    if (!token) {
      setCartItems(prev => {
        const existing = prev.find(item => item.menuItemId === menuItemId);
        let updated: CartItem[];
        if (quantity <= 0) {
          updated = prev.filter(item => item.menuItemId !== menuItemId);
        } else if (existing) {
          updated = prev.map(item => item.menuItemId === menuItemId ? { ...item, quantity } : item);
        } else if (menuItem) {
          updated = [...prev, {
            id: `guest:${menuItemId}`,
            menuItemId,
            quantity,
            menuItem
          }];
        } else {
          updated = prev;
        }
        localStorage.setItem("foodexpress_guest_cart", JSON.stringify(updated));
        return updated;
      });
      return true;
    }
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ menuItemId, quantity })
      });
      if (response.ok) {
        await fetchCart();
        return true;
      }
    } catch (err) {
      console.error("Cart synchronization exception:", err);
    }
    return false;
  };

  const handleRemoveCartItem = async (menuItemId: string): Promise<boolean> => {
    if (!token) {
      setCartItems(prev => {
        const updated = prev.filter(item => item.menuItemId !== menuItemId);
        localStorage.setItem("foodexpress_guest_cart", JSON.stringify(updated));
        return updated;
      });
      return true;
    }
    try {
      const response = await fetch(`/api/cart/${menuItemId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Token ${token}`
        }
      });
      if (response.ok) {
        await fetchCart();
        return true;
      }
    } catch (err) {
      console.error("Cart line deletion failure:", err);
    }
    return false;
  };

  const handleClearCartItems = async (): Promise<boolean> => {
    if (!token) {
      setCartItems([]);
      localStorage.removeItem("foodexpress_guest_cart");
      return true;
    }
    try {
      const response = await fetch("/api/cart", {
        method: "DELETE",
        headers: {
          "Authorization": `Token ${token}`
        }
      });
      if (response.ok) {
        await fetchCart();
        return true;
      }
    } catch (err) {
      console.error("Cart empty request failure:", err);
    }
    return false;
  };

  // Build high-efficiency associative quantities map: menuItemId -> quantity
  const cartQuantitiesMap = cartItems.reduce<Record<string, number>>((acc, item) => {
    acc[item.menuItemId] = item.quantity;
    return acc;
  }, {});

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  // Guard routing elements to enforce session locks
  const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    if (!token) {
      return <Navigate to="/login" replace />;
    }
    return <>{children}</>;
  };

  const showNavbar = location.pathname !== "/login";

  return (
    <div className="app-viewport">
      {showNavbar && (
        <header className="main-navigation-bar" id="app_header">
          <div className="brand-section" onClick={() => navigate("/")} id="header_logo">
            <Utensils size={24} className="brand-logo-icon" />
            <span>FoodExpress</span>
          </div>

          <nav className="nav-links-cluster">
            <button
              className={`nav-link ${location.pathname === "/" || location.pathname.startsWith("/restaurant") ? "active" : ""}`}
              onClick={() => navigate("/")}
              id="nav_restaurants"
            >
              Restaurants
            </button>
            <button
              className={`nav-link ${location.pathname === "/cart" ? "active" : ""}`}
              onClick={() => navigate("/cart")}
              id="nav_cart"
            >
              <div className="cart-icon-badge-box">
                <ShoppingBag size={18} />
                {totalCartCount > 0 && (
                  <span className="cart-count-badge" id="nav_cart_badge">
                    {totalCartCount}
                  </span>
                )}
              </div>
              <span>Cart</span>
            </button>
            <button
              className={`nav-link ${location.pathname === "/tracking" ? "active" : ""}`}
              onClick={() => navigate("/tracking")}
              id="nav_tracking"
            >
              <Clock size={18} />
              <span>Orders</span>
            </button>

            {user && user.username.startsWith("owner_") && (
              <button
                className={`nav-link ${location.pathname === "/owner-dashboard" ? "active" : ""}`}
                onClick={() => navigate("/owner-dashboard")}
                id="nav_owner_dashboard"
                style={{ color: "var(--accent)" }}
              >
                <Store size={18} />
                <span>Store Admin</span>
              </button>
            )}

            {user ? (
              <div className="user-identity-badge" id="header_user_identity">
                <UserIcon size={14} className="accent-color" />
                <span>{user.username}</span>
                <button className="sign-out-btn" onClick={() => { logout(); navigate("/login"); }} title="Sign Out" id="nav_signout_btn">
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <button className="nav-link sign-in-trigger" onClick={() => navigate("/login")}>
                Sign In
              </button>
            )}
          </nav>
        </header>
      )}

      <main className="primary-content-viewport" id="app_main_content">
        <Routes>
          {/* Primary directory listing */}
          <Route
            path="/"
            element={
              <RestaurantList
                onSelectRestaurant={(id) => navigate(`/restaurant/${id}`)}
              />
            }
          />

          {/* User register and sign in form views */}
          <Route
            path="/login"
            element={
              token ? (
                <Navigate to="/" replace />
              ) : (
                <LoginRegister onSuccess={() => {
                  const urlParams = new URLSearchParams(window.location.hash.split("?")[1] || "");
                  const redirect = urlParams.get("redirect");
                  if (redirect === "checkout" || localStorage.getItem("foodexpress_guest_cart")) {
                    navigate("/checkout");
                  } else {
                    navigate("/");
                  }
                }} />
              )
            }
          />

          {/* Restaurant menu detail catalog route */}
          <Route
            path="/restaurant/:id"
            element={
              <RestaurantMenuWrapper
                token={token}
                onBack={() => navigate("/")}
                onAddToCart={handleAddToCart}
                cartQuantities={cartQuantitiesMap}
              />
            }
          />

          {/* Cart view page (unprotected) */}
          <Route
            path="/cart"
            element={
              <Cart
                cartItems={cartItems}
                onUpdateQuantity={handleAddToCart}
                onRemoveItem={handleRemoveCartItem}
                onClearCart={handleClearCartItems}
                onProceedToCheckout={() => {
                  if (!token) {
                    navigate("/login?redirect=checkout");
                  } else {
                    navigate("/checkout");
                  }
                }}
                onExploreMore={() => navigate("/")}
              />
            }
          />

          {/* Checkout view protected page */}
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                {cartItems.length === 0 ? (
                  <Navigate to="/cart" replace />
                ) : (
                  <Checkout
                    cartItems={cartItems}
                    restaurants={restaurants}
                    onGoBackToCart={() => navigate("/cart")}
                    onOrderPlaced={(order) => {
                      // Save active ID and proceed straight to order trackers
                      setActiveOrderId(order.id);
                      setCartItems([]); // Flush local display cart
                      navigate("/tracking");
                    }}
                  />
                )}
              </ProtectedRoute>
            }
          />

          {/* Active order status tracking screen page */}
          <Route
            path="/tracking"
            element={
              <ProtectedRoute>
                <OrderTracking
                  token={token}
                  activeOrderId={activeOrderId}
                  onNavigateToRestaurants={() => navigate("/")}
                />
              </ProtectedRoute>
            }
          />

          {/* Restaurant Owner Dashboard */}
          <Route
            path="/owner-dashboard"
            element={
              <ProtectedRoute>
                <RestaurantOwnerDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback pattern redirects back to primary page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
};

// Help match react router's dynamic parameter signature within functional components
const RestaurantMenuWrapper: React.FC<{
  token: string | null;
  onBack: () => void;
  onAddToCart: (menuItemId: string, quantity: number) => Promise<boolean>;
  cartQuantities: Record<string, number>;
}> = ({ token, onBack, onAddToCart, cartQuantities }) => {
  const navigate = useNavigate();
  // Safe parsing index checks
  const urlParts = window.location.hash.split("/");
  const restaurantId = urlParts[urlParts.length - 1];

  if (!restaurantId) {
    return (
      <div className="error-view">
        <p>Invalid restaurant identifier request.</p>
        <button onClick={onBack}>Go Back</button>
      </div>
    );
  }

  return (
    <RestaurantMenu
      restaurantId={restaurantId}
      token={token}
      onBack={onBack}
      onAddToCart={onAddToCart}
      cartQuantities={cartQuantities}
    />
  );
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}
