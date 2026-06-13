import React, { useEffect, useState } from "react";
import { Restaurant } from "./types";
import { Search, MapPin, Star, ArrowRight } from "lucide-react";

interface RestaurantListProps {
  onSelectRestaurant: (id: string) => void;
}

export const RestaurantList: React.FC<RestaurantListProps> = ({ onSelectRestaurant }) => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      const response = await fetch("/api/restaurants");
      if (!response.ok) {
        throw new Error("Unable to load dining establishments library.");
      }
      const data = await response.json();
      setRestaurants(data);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || "Failed connecting to database catalog.");
      setLoading(false);
    }
  };

  const filteredRestaurants = restaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="catalog-container fade-in" id="restaurants_pane">
      {/* Search Header Banner */}
      <div className="hero-section">
        <h2>Craving Something Delicious?</h2>
        <p>Browse top local campus-approved restaurants, order customized culinary works, and track instant doorstep deliveries.</p>
        
        <div className="search-bar-wrapper">
          <Search size={20} className="search-icon" />
          <input
            id="restaurant_search"
            type="text"
            placeholder="Search kitchens, pasta, burgers, gourmet food..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="section-title-bar">
        <h3>Available Restaurants ({filteredRestaurants.length})</h3>
      </div>

      {error && (
        <div className="error-banner" id="restaurants_network_error">
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="loading-spinner-wrapper" id="restaurants_loading">
          <div className="spinner"></div>
          <p>Scouring local culinary directories...</p>
        </div>
      ) : (
        <>
          {filteredRestaurants.length === 0 ? (
            <div className="empty-results-card" id="no_restaurants_found">
              <p>No restaurants found matching your query details.</p>
              <button className="reset-btn" onClick={() => setSearchQuery("")}>Show All Kitchens</button>
            </div>
          ) : (
            <div className="restaurants-grid" id="restaurants_grid_container">
              {filteredRestaurants.map((rest) => (
                <div
                  key={rest.id}
                  className="restaurant-card"
                  id={`restaurant_card_${rest.id}`}
                  onClick={() => onSelectRestaurant(rest.id)}
                >
                  <div className="card-image-wrapper">
                    <img src={rest.imageUrl} alt={rest.name} referrerPolicy="no-referrer" />
                    <span className="card-rating">
                      <Star size={14} className="star-icon" fill="currentColor" /> 4.8
                    </span>
                  </div>
                  <div className="card-content-body">
                    <h4>{rest.name}</h4>
                    <p className="card-desc">{rest.description}</p>
                    <div className="card-footer-info">
                      <span className="card-location">
                        <MapPin size={14} className="location-icon" /> {rest.address}
                      </span>
                      <button className="view-menu-action">
                        <span>Menu</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
