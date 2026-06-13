import React, { useEffect, useState } from "react";
import { Restaurant, MenuItem } from "./types";
import { ArrowLeft, Plus, Minus, ShoppingCart, Check } from "lucide-react";

interface RestaurantMenuProps {
  restaurantId: string;
  token: string | null;
  onBack: () => void;
  onAddToCart: (menuItemId: string, quantity: number, menuItem?: MenuItem) => Promise<boolean>;
  cartQuantities: Record<string, number>; // Map: menuItemId -> current cart qty
}

export const RestaurantMenu: React.FC<RestaurantMenuProps> = ({
  restaurantId,
  token,
  onBack,
  onAddToCart,
  cartQuantities
}) => {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  
  // Feedback states to show visual "Added ✅" state temporarily
  const [addedFeedback, setAddedFeedback] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchMenuData();
  }, [restaurantId]);

  const fetchMenuData = async () => {
    setLoading(true);
    try {
      // Parallel requests for optimal payload delivery speed
      const [resRest, resMenu] = await Promise.all([
        fetch(`/api/restaurants/${restaurantId}`),
        fetch(`/api/restaurants/${restaurantId}/menu`)
      ]);

      if (!resRest.ok || !resMenu.ok) {
        throw new Error("Unable to retrieve details for active dining partner.");
      }

      const restData = await resRest.json();
      const menuData = await resMenu.json();

      setRestaurant(restData);
      setMenuItems(menuData);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || "Failed fetching menus library.");
      setLoading(false);
    }
  };

  // Extract unique categories for category tabs
  const categories = ["All", ...Array.from(new Set(menuItems.map((item) => item.category)))];

  const filteredItems = activeCategory === "All"
    ? menuItems
    : menuItems.filter((item) => item.category === activeCategory);

  const handleAddAction = async (item: MenuItem) => {
    const currentQty = cartQuantities[item.id] || 0;
    const success = await onAddToCart(item.id, currentQty + 1, item);
    if (success) {
      // Trigger simple temporary feedback highlight
      setAddedFeedback(prev => ({ ...prev, [item.id]: true }));
      setTimeout(() => {
        setAddedFeedback(prev => ({ ...prev, [item.id]: false }));
      }, 1000);
    }
  };

  const handleSubtractAction = async (item: MenuItem) => {
    const currentQty = cartQuantities[item.id] || 0;
    if (currentQty <= 0) return;
    await onAddToCart(item.id, currentQty - 1, item);
  };

  if (loading) {
    return (
      <div className="loading-spinner-wrapper" id="menu_loading">
        <div className="spinner"></div>
        <p>Grooming our culinary options list...</p>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="error-view" id="menu_error_panel">
        <h3>Something went askew</h3>
        <p>{error || "We couldn't pull the specific catalog records."}</p>
        <button className="back-nav-btn" onClick={onBack}>
          <ArrowLeft size={16} /> Close & Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="menu-container fade-in" id="menu_details_pane">
      {/* Menu Header Details banner styling */}
      <div className="menu-hero-banner" style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.85)), url(${restaurant.imageUrl})` }}>
        <button className="back-circle-btn" onClick={onBack} title="Back to Restaurants">
          <ArrowLeft size={18} />
        </button>
        <div className="menu-hero-branding">
          <h2>{restaurant.name}</h2>
          <p className="menu-desc">{restaurant.description}</p>
          <p className="menu-loc">{restaurant.address}</p>
        </div>
      </div>

      {/* Categories Tabs Filter */}
      <div className="category-tabs-bar" id="category_bar">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`category-tab ${activeCategory === cat ? "active" : ""}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Catalog items display list/grid */}
      <div className="menu-listing" id="menu_listing_grid">
        {filteredItems.length === 0 ? (
          <div className="empty-results-card">
            <p>No culinary options registered in segment '{activeCategory}'.</p>
          </div>
        ) : (
          <div className="menu-items-grid">
            {filteredItems.map((item) => {
              const qtyInCart = cartQuantities[item.id] || 0;
              const isAdded = addedFeedback[item.id];
              
              return (
                <div key={item.id} className="menu-item-card" id={`menu_item_${item.id}`}>
                   <div className="menu-item-details">
                     <span className="item-label-category">{item.category}</span>
                     <h5>{item.name}</h5>
                     <p className="item-desc">{item.description}</p>
                     <span className="item-price">PKR {item.price.toFixed(2)}</span>
                   </div>
 
                   <div className="item-action-controls">
                     {qtyInCart > 0 ? (
                       <div className="quantity-adjuster-pill">
                         <button
                           className="adjust-btn minus"
                           onClick={() => handleSubtractAction(item)}
                           title="Reduce Quantity"
                         >
                           <Minus size={14} />
                         </button>
                         <span className="quantity-display">{qtyInCart}</span>
                         <button
                           className="adjust-btn plus"
                           onClick={() => handleAddAction(item)}
                           title="Add More"
                         >
                           <Plus size={14} />
                         </button>
                       </div>
                     ) : (
                       <button
                         className={`add-cart-btn ${isAdded ? "success" : ""}`}
                         onClick={() => handleAddAction(item)}
                       >
                         {isAdded ? (
                           <>
                             <Check size={14} /> <span>Added</span>
                           </>
                         ) : (
                           <>
                             <ShoppingCart size={14} /> <span>Add to Cart</span>
                           </>
                         )}
                       </button>
                     )}
                   </div>
                 </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
