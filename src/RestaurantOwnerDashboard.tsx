import React, { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Store,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  MapPin,
  User,
  Coffee,
  Check,
  Package,
  FileText,
  DollarSign
} from "lucide-react";

interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  category: string;
}

interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: string;
  userId: string;
  username?: string;
  restaurantId: string;
  items: OrderItem[];
  totalPrice: number;
  status: "Pending" | "Preparing" | "Out for Delivery" | "Delivered";
  paymentStatus: "Unpaid" | "Paid";
  deliveryAddress: string;
  createdAt: string;
}

interface RestaurantDetails {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  address: string;
}

export const RestaurantOwnerDashboard: React.FC = () => {
  const { token, user } = useAuth();
  const navigate = useNavigate();

  // Route security state
  const [isCheckingOwner, setIsCheckingOwner] = useState<boolean>(true);
  const [isOwner, setIsOwner] = useState<boolean>(false);
  const [ownedRestaurantName, setOwnedRestaurantName] = useState<string>("Your Store");

  // Dashboard sections tabs
  const [activeTab, setActiveTab] = useState<"orders" | "menu" | "profile">("orders");

  // State data groups
  const [restaurant, setRestaurant] = useState<RestaurantDetails | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // Loading states
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);
  const [loadingMenu, setLoadingMenu] = useState<boolean>(false);
  const [loadingProfile, setLoadingProfile] = useState<boolean>(false);

  // Forms / Modal states
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Menu item modal state
  const [newItemName, setNewItemName] = useState<string>("");
  const [newItemDesc, setNewItemDesc] = useState<string>("");
  const [newItemPrice, setNewItemPrice] = useState<string>("");
  const [newItemCategory, setNewItemCategory] = useState<string>("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isMenuFormOpen, setIsMenuFormOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    checkOwnerStatus();
  }, [token]);

  const checkOwnerStatus = async () => {
    try {
      const response = await fetch("/api/restaurant-admin/owner-status", {
        headers: {
          "Authorization": `Token ${token}`
        }
      });
      if (!response.ok) throw new Error();
      const statusData = await response.json();
      if (statusData.isOwner) {
        setIsOwner(true);
        setOwnedRestaurantName(statusData.restaurantName);
        fetchDashboardData();
      } else {
        setIsOwner(false);
      }
    } catch (err) {
      setIsOwner(false);
    } finally {
      setIsCheckingOwner(false);
    }
  };

  const fetchDashboardData = () => {
    fetchRestaurantDetails();
    fetchMenuItems();
    fetchOrdersList();
  };

  const fetchRestaurantDetails = async () => {
    setLoadingProfile(true);
    try {
      const res = await fetch("/api/restaurant-admin/restaurant", {
        headers: { "Authorization": `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRestaurant(data);
      }
    } catch {
      console.warn("Failed loading restaurant profile.");
    } finally {
      setLoadingProfile(false);
    }
  };

  const fetchMenuItems = async () => {
    setLoadingMenu(true);
    try {
      const res = await fetch("/api/restaurant-admin/menu", {
        headers: { "Authorization": `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMenuItems(data);
      }
    } catch {
      console.warn("Failed loading restaurant menu.");
    } finally {
      setLoadingMenu(false);
    }
  };

  const fetchOrdersList = async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch("/api/restaurant-admin/orders", {
        headers: { "Authorization": `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch {
      console.warn("Failed loading orders pipeline.");
    } finally {
      setLoadingOrders(false);
    }
  };

  // Status transitions handler
  const handleUpdateOrderStatus = async (orderId: string, nextStatus: Order["status"]) => {
    try {
      const response = await fetch(`/api/restaurant-admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: nextStatus })
      });

      if (response.ok) {
        // Refresh orders list
        fetchOrdersList();
        showNotification(`Order status updated to "${nextStatus}"`);
      } else {
        const err = await response.json();
        setErrorMsg(err.error || "Failed to update order status.");
      }
    } catch {
      setErrorMsg("Error changing status.");
    }
  };

  // Add or Edit Menu Item Form submissions
  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName || !newItemPrice || !newItemCategory) {
      setErrorMsg("Name, Price and Category are required.");
      return;
    }

    const priceNum = parseFloat(newItemPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setErrorMsg("Please enter a valid positive price.");
      return;
    }

    const payload = {
      name: newItemName,
      description: newItemDesc,
      price: priceNum,
      category: newItemCategory
    };

    try {
      const url = editingItemId
        ? `/api/restaurant-admin/menu/${editingItemId}`
        : "/api/restaurant-admin/menu";
      const method = editingItemId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showNotification(editingItemId ? "Menu item edited!" : "Added menu item!");
        closeMenuForm();
        fetchMenuItems();
      } else {
        const data = await res.json();
        setErrorMsg(data.error || "Failed to save menu item.");
      }
    } catch {
      setErrorMsg("Error communicating with servers.");
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    if (!window.confirm("Are you sure you want to delete this menu item?")) return;
    try {
      const res = await fetch(`/api/restaurant-admin/menu/${itemId}`, {
        method: "DELETE",
        headers: { "Authorization": `Token ${token}` }
      });
      if (res.ok) {
        showNotification("Menu item deleted.");
        fetchMenuItems();
      } else {
        const d = await res.json();
        setErrorMsg(d.error || "Could not delete.");
      }
    } catch {
      setErrorMsg("Network error.");
    }
  };

  // Restaurant profile update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurant) return;

    try {
      const res = await fetch("/api/restaurant-admin/restaurant", {
        method: "PUT",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: restaurant.name,
          description: restaurant.description,
          imageUrl: restaurant.imageUrl,
          address: restaurant.address
        })
      });

      if (res.ok) {
        showNotification("Restaurant profile updated successfully!");
        const updated = await res.json();
        setRestaurant(updated);
        setOwnedRestaurantName(updated.name);
      } else {
        const d = await res.json();
        setErrorMsg(d.error || "Update failed.");
      }
    } catch {
      setErrorMsg("Server profile error.");
    }
  };

  const showNotification = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const openEditForm = (item: MenuItem) => {
    setEditingItemId(item.id);
    setNewItemName(item.name);
    setNewItemDesc(item.description);
    setNewItemPrice(item.price.toString());
    setNewItemCategory(item.category);
    setIsMenuFormOpen(true);
    setErrorMsg(null);
  };

  const closeMenuForm = () => {
    setEditingItemId(null);
    setNewItemName("");
    setNewItemDesc("");
    setNewItemPrice("");
    setNewItemCategory("");
    setIsMenuFormOpen(false);
    setErrorMsg(null);
  };

  if (isCheckingOwner) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-t-[var(--primary-color)] rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-400">Verifying merchant system accesses...</p>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 rounded-2xl bg-gray-900 border border-red-900/30 text-center shadow-2xl">
        <div className="w-16 h-16 bg-red-900/20 text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
          <Store size={32} />
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Merchant Verification Failed</h3>
        <p className="text-gray-400 text-sm mb-6">
          Your current registered account does not own a dining partner storefront. To try a merchant account:
        </p>
        <div className="p-4 rounded-xl bg-black/40 text-left text-xs mb-6 font-mono text-gray-300 space-y-1">
          <div><strong>Test Role Username:</strong> owner_bella</div>
          <div><strong>Test Role Password:</strong> password123</div>
        </div>
        <button
          onClick={() => navigate("/login")}
          className="w-full py-2.5 rounded-lg bg-[var(--primary-color)] text-white hover:bg-opacity-95 transition"
        >
          Go to Sign-In Screen
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 fade-in">
      {/* Title & Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-gray-800 pb-6">
        <div>
          <span className="text-xs font-mono font-semibold text-[var(--accent)] tracking-widest uppercase">Merchant Administration Portal</span>
          <h2 className="text-3xl font-bold tracking-tight text-white mb-1 flex items-center gap-2">
            <Store className="text-[var(--primary-color)]" size={30} />
            {ownedRestaurantName}
          </h2>
          <p className="text-gray-400 text-sm">Welcome back! Manage item catalogs, fulfill cooking pipelines and track reviews.</p>
        </div>

        <button
          onClick={fetchDashboardData}
          className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg flex items-center gap-2 transition"
        >
          Sync Live Pipelines
        </button>
      </div>

      {/* Notifications bar */}
      {successMsg && (
        <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl mb-6 text-sm flex items-center gap-2 animate-scale-up">
          <Check size={18} />
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-950/40 border border-red-500/30 text-red-400 p-4 rounded-xl mb-6 text-sm flex items-center gap-2 animate-scale-up">
          <Check size={18} />
          {errorMsg}
        </div>
      )}

      {/* Layout Tabs */}
      <div className="flex gap-2 border-b border-gray-800 mb-6">
        <button
          onClick={() => { setActiveTab("orders"); setErrorMsg(null); }}
          className={`px-4 py-2.5 font-medium text-sm border-b-2 transition ${
            activeTab === "orders" ? "border-[var(--primary-color)] text-white" : "border-transparent text-gray-400 hover:text-gray-300"
          }`}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          onClick={() => { setActiveTab("menu"); setErrorMsg(null); }}
          className={`px-4 py-2.5 font-medium text-sm border-b-2 transition ${
            activeTab === "menu" ? "border-[var(--primary-color)] text-white" : "border-transparent text-gray-400 hover:text-gray-300"
          }`}
        >
          Menu Management
        </button>
        <button
          onClick={() => { setActiveTab("profile"); setErrorMsg(null); }}
          className={`px-4 py-2.5 font-medium text-sm border-b-2 transition ${
            activeTab === "profile" ? "border-[var(--primary-color)] text-white" : "border-transparent text-gray-400 hover:text-gray-300"
          }`}
        >
          Store Settings
        </button>
      </div>

      {/* --- Tab Content: Customer Orders Pipeline --- */}
      {activeTab === "orders" && (
        <div>
          {loadingOrders ? (
            <div className="text-center py-12 text-gray-400">Syncing cooking lines...</div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16 bg-gray-900 border border-gray-800 rounded-2xl">
              <Package className="mx-auto text-gray-500 mb-3" size={40} />
              <p className="text-gray-300 font-medium">Orders catalog is clean</p>
              <p className="text-gray-500 text-xs mt-1">Pending payments or checkout completions will trigger alerts here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {orders.map((o) => (
                <div key={o.id} className="bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-lg p-6 hover:border-gray-700 transition">
                  <div className="flex justify-between items-start border-b border-gray-800 pb-4 mb-4">
                    <div>
                      <span className="text-xs bg-gray-800 px-2 py-1 rounded text-gray-300 font-mono font-medium">Order #{o.id}</span>
                      <div className="flex items-center gap-1.5 mt-2 text-gray-400 text-xs">
                        <User size={13} />
                        <span>{o.username || "Customer"}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider ${
                        o.status === "Delivered" ? "bg-emerald-900/40 text-emerald-400" :
                        o.status === "Out for Delivery" ? "bg-blue-900/40 text-blue-400" :
                        o.status === "Preparing" ? "bg-amber-900/40 text-amber-400" :
                        "bg-gray-800 text-gray-300"
                      }`}>{o.status}</span>
                      <p className="text-white font-bold mt-1.5">PKR {o.totalPrice.toFixed(2)}</p>
                    </div>
                  </div>

                  {/* Order items lists */}
                  <div className="space-y-2 mb-4 bg-black/30 p-3 rounded-lg border border-gray-900">
                    <p className="text-[10px] uppercase text-gray-500 font-bold tracking-widest flex items-center gap-1"><FileText size={10}/> Line Items</p>
                    {o.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm text-gray-300">
                        <span>{item.quantity}x {item.name}</span>
                        <span className="text-gray-500">PKR {(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Delivery Location */}
                  <div className="flex items-start gap-2 text-xs text-gray-400 mb-6">
                    <MapPin className="mt-0.5 text-gray-500 shrink-0" size={14} />
                    <div>
                      <strong className="text-gray-300">Delivery Address:</strong>
                      <p className="mt-0.5 leading-relaxed">{o.deliveryAddress}</p>
                    </div>
                  </div>

                  {/* Actions Pipeline Button Block */}
                  <div className="border-t border-gray-800 pt-4">
                    <p className="text-xs text-gray-500 font-semibold mb-2 uppercase tracking-wide">Advance Fulfillments Status:</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, "Preparing")}
                        disabled={o.status === "Preparing" || o.status === "Out for Delivery" || o.status === "Delivered"}
                        className="text-xs px-3 py-1.5 rounded bg-amber-600/20 text-amber-400 border border-amber-600/30 hover:bg-amber-600/30 disabled:opacity-30 disabled:pointer-events-none transition"
                      >
                        Start Cooking
                      </button>
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, "Out for Delivery")}
                        disabled={o.status === "Out for Delivery" || o.status === "Delivered" || o.status === "Pending"}
                        className="text-xs px-3 py-1.5 rounded bg-blue-600/20 text-blue-400 border border-blue-600/30 hover:bg-blue-600/30 disabled:opacity-30 disabled:pointer-events-none transition"
                      >
                        Dispatch Driver
                      </button>
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, "Delivered")}
                        disabled={o.status === "Delivered" || o.status === "Pending" || o.status === "Preparing"}
                        className="text-xs px-3 py-1.5 rounded bg-emerald-600/20 text-emerald-400 border border-emerald-600/30 hover:bg-emerald-600/30 disabled:opacity-30 disabled:pointer-events-none transition"
                      >
                        Complete Delivery
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- Tab Content: Menu Catalog Manager --- */}
      {activeTab === "menu" && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-white">Store Dish Menu ({menuItems.length})</h3>
            <button
              onClick={() => { setEditingItemId(null); setIsMenuFormOpen(true); }}
              className="px-4 py-2 rounded-lg bg-[var(--primary-color)] hover:bg-opacity-95 text-white font-medium text-xs flex items-center gap-1.5 transition"
            >
              <Plus size={14} /> Add Menu Item
            </button>
          </div>

          {/* New Item Modal Panel Drawer Overlay */}
          {isMenuFormOpen && (
            <div className="mb-8 p-6 bg-gray-900/60 border border-gray-800 rounded-2xl animate-scale-up">
              <h4 className="text-md font-semibold text-white mb-4">
                {editingItemId ? "Modify Delicious Dish Item" : "Create New Dish Addition"}
              </h4>

              <form onSubmit={handleSaveMenuItem} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Dish Name*</label>
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="e.g. Classic Caprese Salad"
                    className="w-full text-sm px-3.5 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white outline-none focus:border-gray-700"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Category*</label>
                  <input
                    type="text"
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    placeholder="e.g. Appetizer, Pizza, Pizza, Pasta"
                    className="w-full text-sm px-3.5 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white outline-none focus:border-gray-700"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Price (PKR)*</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    placeholder="e.g. 750"
                    className="w-full text-sm px-3.5 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white outline-none focus:border-gray-700"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Description</label>
                  <input
                    type="text"
                    value={newItemDesc}
                    onChange={(e) => setNewItemDesc(e.target.value)}
                    placeholder="e.g. Creamy yogurt-marinated chicken chunks charbroiled to smoky perfection..."
                    className="w-full text-sm px-3.5 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white outline-none focus:border-gray-700"
                  />
                </div>

                <div className="md:col-span-2 flex justify-end gap-2 mt-4">
                  <button
                    type="button"
                    onClick={closeMenuForm}
                    className="px-4 py-2 border border-gray-800 rounded-lg text-xs text-gray-400 hover:bg-gray-850"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[var(--primary-color)] text-white font-semibold text-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {loadingMenu ? (
            <div className="text-center py-12 text-gray-400">Loading catalog lines...</div>
          ) : menuItems.length === 0 ? (
            <div className="text-center py-16 bg-gray-900 border border-gray-800 rounded-2xl">
              <Coffee className="mx-auto text-gray-500 mb-3" size={40} />
              <p className="text-gray-300 font-medium font-sans">No menu items listed yet</p>
              <button
                onClick={() => setIsMenuFormOpen(true)}
                className="mt-3 px-4 py-1.5 rounded-lg border border-gray-800 text-xs text-gray-400 hover:bg-gray-800"
              >
                Create First Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {menuItems.map((item) => (
                <div key={item.id} className="bg-gray-950 border border-gray-800 rounded-2xl p-5 flex flex-col justify-between hover:border-gray-700 transition relative">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs bg-gray-850 px-2 py-0.5 rounded text-gray-400 uppercase font-semibold">{item.category}</span>
                      <strong className="text-[var(--accent)] text-lg">PKR {parseFloat(item.price as any).toFixed(2)}</strong>
                    </div>
                    <h4 className="text-md font-bold text-white mb-1">{item.name}</h4>
                    <p className="text-xs text-gray-400 leading-relaxed">{item.description || "No description provided."}</p>
                  </div>

                  <div className="flex gap-2 border-t border-gray-850 pt-4 mt-4">
                    <button
                      onClick={() => openEditForm(item)}
                      className="flex-1 py-1.5 bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 rounded-lg text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Edit2 size={12} /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteMenuItem(item.id)}
                      className="py-1.5 px-3 bg-red-950/20 hover:bg-red-950/40 border border-red-500/30 text-red-400 rounded-lg text-xs flex items-center justify-center transition"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- Tab Content: Restaurant Profile Details --- */}
      {activeTab === "profile" && (
        <div className="max-w-xl">
          {loadingProfile ? (
            <div className="text-center py-12 text-gray-400">Loading settings...</div>
          ) : !restaurant ? (
            <div className="text-center py-12 text-gray-400">Merchant catalog records missing.</div>
          ) : (
            <form onSubmit={handleUpdateProfile} className="space-y-5 bg-gray-950 border border-gray-800 p-6 rounded-2xl shadow-xl">
              <h3 className="text-lg font-bold text-white mb-1.5 flex items-center gap-2">Store Branding Settings</h3>
              
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">Digital Storefront Name*</label>
                <input
                  type="text"
                  value={restaurant.name}
                  onChange={(e) => setRestaurant({ ...restaurant, name: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-gray-900 border border-gray-800 text-white outline-none focus:border-gray-700"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">Culinary Description</label>
                <textarea
                  value={restaurant.description}
                  onChange={(e) => setRestaurant({ ...restaurant, description: e.target.value })}
                  rows={3}
                  className="w-full text-sm p-3 rounded-lg bg-gray-900 border border-gray-800 text-white outline-none focus:border-gray-700 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">Storefront Banner Image URL</label>
                <input
                  type="text"
                  value={restaurant.imageUrl}
                  onChange={(e) => setRestaurant({ ...restaurant, imageUrl: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-gray-900 border border-gray-800 text-white outline-none focus:border-gray-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">Physical Restaurant Address*</label>
                <input
                  type="text"
                  value={restaurant.address}
                  onChange={(e) => setRestaurant({ ...restaurant, address: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-gray-900 border border-gray-800 text-white outline-none focus:border-gray-700"
                  required
                />
              </div>

              <div className="pt-4 border-t border-gray-850 justify-end flex">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[var(--primary-color)] text-white font-bold text-xs"
                >
                  Save Store Settings
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
