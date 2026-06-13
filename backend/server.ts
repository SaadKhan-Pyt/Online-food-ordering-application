import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

// Simple in-memory/JSON store for persistent data emulation across requests
// Since it's a server, variables persist in memory as long as it's running
interface DBUser {
  id: string;
  username: string;
  passwordHash: string; // Plain-text for mock simplicity in university project
  email: string;
  phone: string;
  address: string;
}

interface DBRestaurant {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  address: string;
}

interface DBMenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  category: string;
}

interface DBCartItem {
  id: string; // userId:menuItemId
  userId: string;
  menuItemId: string;
  quantity: number;
}

interface DBOrder {
  id: string;
  userId: string;
  restaurantId: string;
  restaurantName: string;
  items: {
    menuItemId: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  totalPrice: number;
  status: "Pending" | "Preparing" | "Out for Delivery" | "Delivered";
  paymentStatus: "Unpaid" | "Paid";
  paymentMethod: "Card" | "COD";
  deliveryAddress: string;
  createdAt: string; // ISO String
}

interface DBReview {
  id: string;
  userId: string;
  username: string;
  restaurantId: string;
  rating: number; // 1-5
  text: string;
  createdAt: string;
}

interface DBRestaurantOwner {
  id: string;
  userId: string;
  restaurantId: string;
}

// Initial Mock Restaurants
const RESTAURANTS: DBRestaurant[] = [
  {
    id: "rest1",
    name: "Bella Italia",
    description: "Authentic wood-fired pizzas, handcrafted pastas, and fine Italian desserts.",
    imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    address: "M.M. Alam Road, Gulberg III, Lahore"
  },
  {
    id: "rest2",
    name: "Bite Burger Co.",
    description: "Sizzling hand-pressed burger patties, signature garlic fries, and malt shakes.",
    imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    address: "Block H3, Johar Town, Lahore"
  },
  {
    id: "rest3",
    name: "Sakura Sushi",
    description: "Precision-sliced sashimi, premium rolls, and delightful hot ramen bowls.",
    imageUrl: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    address: "DHA Phase 5, Lahore"
  },
  {
    id: "rest4",
    name: "The Green Garden",
    description: "Fresh leafy salads, cold-pressed green smoothies, and nutrient-packed bowls.",
    imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    address: "Samanabad, Lahore"
  },
  {
    id: "rest5",
    name: "Khyber Shinwari",
    description: "Traditional aromatic subcontinental barbecue, hot spicy Karahis, savory Handi, and freshly made oven-baked Naans.",
    imageUrl: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    address: "Z-Block, DHA Phase 3, Lahore"
  }
];

// Initial Mock Menu Items linked to Restaurant ID
const MENU_ITEMS: DBMenuItem[] = [
  // Bella Italia (rest1)
  { id: "menu1", restaurantId: "rest1", name: "Margherita Pizza", description: "Fresh mozzarella, ripe vine tomatoes, basil leaves, extra virgin olive oil.", price: 1250, category: "Pizza" },
  { id: "menu2", restaurantId: "rest1", name: "Fettuccine Alfredo", description: "Fettuccine pasta in rich buttery garlic Parmesan cheese cream sauce.", price: 1450, category: "Pasta" },
  { id: "menu3", restaurantId: "rest1", name: "Tiramisu", description: "Layers of espresso-soaked ladyfingers, creamy mascarpone and cocoa dusting.", price: 650, category: "Dessert" },
  { id: "menu4", restaurantId: "rest1", name: "Truffle Garlic Bread", description: "Toasted slices of rustic sourdough smothered in truffle-infused garlic butter.", price: 450, category: "Appetizer" },

  // Bite Burger Co. (rest2)
  { id: "menu5", restaurantId: "rest2", name: "The Big Bite Burger", description: "Double beef patty, aged cheddar public glaze, caramelized onions, sweet pickles, secret sauce.", price: 1150, category: "Burger" },
  { id: "menu6", restaurantId: "rest2", name: "Spicy Buffalo Chicken Wings", description: "Crispy fried wings tossed in sharp, tangy buffalo hot sauce with blue cheese dip.", price: 950, category: "Appetizer" },
  { id: "menu7", restaurantId: "rest2", name: "Garlic Parmesan Truffle Fries", description: "Fresh hand-cut potatoes double fried and laced with truffle oil, garlic seasoning, and finely grated cheese.", price: 490, category: "Sides" },
  { id: "menu8", restaurantId: "rest2", name: "Chocolate Fudge Malt", description: "Thick creamy vanilla malt blended with dark rich Belgian chocolate syrup.", price: 550, category: "Drinks" },

  // Sakura Sushi (rest3)
  { id: "menu9", restaurantId: "rest3", name: "Salmon Avocado Special", description: "Fresh Atlantic salmon, creamy Hass avocado, and cucumber, topped with sesame.", price: 1750, category: "Rolls" },
  { id: "menu10", restaurantId: "rest3", name: "Spicy Crunch Tuna Roll", description: "Minced spicy bluefin tuna, crunchy tempura crumbs, and sweet eel drizzle.", price: 1850, category: "Rolls" },
  { id: "menu11", restaurantId: "rest3", name: "Tonkotsu Miso Ramen", description: "Slow-simmered pork collagen broth, soft noodles, bamboo shoots, soft egg, and roasted belly slice.", price: 1950, category: "Main Course" },
  { id: "menu12", restaurantId: "rest3", name: "Matcha Mochi Ice Cream", description: "Sweet chewy traditional rice wrapper filled with premium green tea ice cream.", price: 690, category: "Dessert" },

  // The Green Garden (rest4)
  { id: "menu13", restaurantId: "rest4", name: "Greek Kale Caesar Salad", description: "Chopped curly kale, sourdough croutons, cherry tomatoes, Kalamata olives, house vegan Caesar dressing.", price: 850, category: "Salads" },
  { id: "menu14", restaurantId: "rest4", name: "Quinoa Power Grain Bowl", description: "Organic quinoa, roasted sweet potato cubes, raw edamame, shredded beets, tahini ginger drizzle.", price: 1050, category: "Bowls" },
  { id: "menu15", restaurantId: "rest4", name: "Avocado Smashed Toast", description: "Griddled artisanal multi-grain bread topped with seasoned premium guacamole and micro greens.", price: 790, category: "Breakfast" },
  { id: "menu16", restaurantId: "rest4", name: "Lean Green Detox Smoothie", description: "Fresh blended baby spinach, crisp cucumber, green apple, ginger slice, lemon, and chia seeds.", price: 550, category: "Drinks" },

  // Khyber Shinwari (rest5)
  { id: "menu17", restaurantId: "rest5", name: "Chicken Shinwari Karahi", description: "Plump pieces of chicken cooked in steel wok with fresh tomatoes, ginger, and garlic in authentic Shinwari style.", price: 1550, category: "Karahis" },
  { id: "menu18", restaurantId: "rest5", name: "Peshawari Mutton Dampukht", description: "Slow steam-cooked mutton with whole potatoes and pure animal fat with hints of black pepper.", price: 2450, category: "Main Course" },
  { id: "menu19", restaurantId: "rest5", name: "Special Garlic Chapli Kebab", description: "Minced beef patties infused with fresh pomegranate seeds, chopped onions, and rich spices, pan-fried.", price: 750, category: "Appetizer" },
  { id: "menu20", restaurantId: "rest5", name: "Roghni Sesame Naan", description: "Clay-oven baked fluffy Roghni naan brushed with pure ghee and sprinkled with white sesame seeds.", price: 80, category: "Breads" },
  { id: "menu21", restaurantId: "rest5", name: "Aromatic Zafrani Kheer", description: "Slow-reduced ground rice pudding dressed with cardamoms, pure saffron threads, and crushed almonds.", price: 290, category: "Dessert" }
];

// Server state (mimicking database tables)
let users: DBUser[] = [
  // Pre-seed a test user
  {
    id: "user1",
    username: "testuser",
    passwordHash: "password123", // Easy password for course validation
    email: "testuser@gmail.com",
    phone: "+923001234567",
    address: "" // Start with empty address as per 'Post-Signup Address Management' requirement
  },
  // Pre-seed restaurant owner accounts
  {
    id: "owner1",
    username: "owner_bella",
    passwordHash: "password123",
    email: "bella@express.com",
    phone: "+923005550101",
    address: "M.M. Alam Road, Gulberg III, Lahore"
  },
  {
    id: "owner2",
    username: "owner_bite",
    passwordHash: "password123",
    email: "bite@express.com",
    phone: "+923005550102",
    address: "Block H3, Johar Town, Lahore"
  },
  {
    id: "owner3",
    username: "owner_khyber",
    passwordHash: "password123",
    email: "khyber@express.pk",
    phone: "+923001234567",
    address: "Z-Block, DHA Phase 3, Lahore"
  }
];

let cartItems: DBCartItem[] = [];
let orders: DBOrder[] = [];

let reviews: DBReview[] = [
  {
    id: "rev1",
    userId: "user1",
    username: "testuser",
    restaurantId: "rest1",
    rating: 5,
    text: "Absolutely delicious! The Margherita Pizza had the perfect sourdough crust and rich sauce.",
    createdAt: new Date(Date.now() - 3600 * 24 * 1000).toISOString()
  },
  {
    id: "rev2",
    userId: "user1",
    username: "testuser",
    restaurantId: "rest2",
    rating: 4,
    text: "Great double-patty burger. Perfectly juicy. Fries were crisp but a bit salty.",
    createdAt: new Date(Date.now() - 3600 * 48 * 1000).toISOString()
  }
];

let restaurantOwners: DBRestaurantOwner[] = [
  { id: "owner_rel_1", userId: "owner1", restaurantId: "rest1" },
  { id: "owner_rel_2", userId: "owner2", restaurantId: "rest2" },
  { id: "owner_rel_3", userId: "owner3", restaurantId: "rest5" }
];

// Tokens list maps authed token strings to User ID
let activeTokens: Record<string, string> = {
  "mock-token-testuser": "user1",
  "mock-token-owner1": "owner1",
  "mock-token-owner2": "owner2",
  "mock-token-owner3": "owner3"
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // CORS middleware for safety and local isolation
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // Auth Helper
  const getAuthedUser = (req: express.Request): DBUser | null => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;
    
    // Support either "Bearer <token>" or "Token <token>" (standard Django Token structure)
    const parts = authHeader.split(" ");
    if (parts.length !== 2) return null;
    
    const token = parts[1];
    const userId = activeTokens[token];
    if (!userId) return null;
    
    const user = users.find(u => u.id === userId);
    return user || null;
  };

  // --- API ROUTES ---

  // 1. REGISTRATION & LOGIN ENDPOINTS
  app.post("/api/auth/register", (req, res) => {
    const { username, email, password, phone } = req.body;

    // Validation
    if (!username || !email || !password) {
      res.status(400).json({ error: "Missing required fields (username, email, password)." });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: "Please enter a valid email address structure." });
      return;
    }

    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      res.status(400).json({ error: "A user with that username already exists." });
      return;
    }

    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      res.status(400).json({ error: "A user with that email already exists." });
      return;
    }

    const newUser: DBUser = {
      id: "user_" + Date.now(),
      username,
      passwordHash: password, // Store password (mock database format)
      email,
      phone: phone || "",
      address: "" // Address initialized as empty, as requested
    };

    users.push(newUser);

    // Create a mock auth token
    const token = `token_${newUser.id}_${Math.random().toString(36).substring(2, 10)}`;
    activeTokens[token] = newUser.id;

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        phone: newUser.phone,
        address: newUser.address
      }
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "Please supply both username and password." });
      return;
    }

    const user = users.find(u => u.username === username && u.passwordHash === password);
    if (!user) {
      res.status(401).json({ error: "Invalid username or password credentials." });
      return;
    }

    const token = `token_${user.id}_${Math.random().toString(36).substring(2, 10)}`;
    activeTokens[token] = user.id;

    res.status(200).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        address: user.address
      }
    });
  });

  // 2. PROFILE MAINTENANCE / ADDRESS MANAGEMENT
  app.get("/api/auth/profile", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized access: Invalid token." });
      return;
    }

    res.status(200).json({
      id: user.id,
      username: user.username,
      email: user.email,
      phone: user.phone,
      address: user.address
    });
  });

  app.post("/api/auth/profile", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized access: Invalid token." });
      return;
    }

    const { address, phone } = req.body;
    
    // Validation
    if (address !== undefined) {
      user.address = address;
    }
    if (phone !== undefined) {
      user.phone = phone;
    }

    res.status(200).json({
      message: "Profile updated successfully.",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        address: user.address
      }
    });
  });

  // 3. RESTAURANTS AND MENU CATALOG
  app.get("/api/restaurants", (req, res) => {
    res.status(200).json(RESTAURANTS);
  });

  app.get("/api/restaurants/:id", (req, res) => {
    const rest = RESTAURANTS.find(r => r.id === req.params.id);
    if (!rest) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }
    res.status(200).json(rest);
  });

  app.get("/api/restaurants/:id/menu", (req, res) => {
    const rest = RESTAURANTS.find(r => r.id === req.params.id);
    if (!rest) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }
    const items = MENU_ITEMS.filter(item => item.restaurantId === req.params.id);
    res.status(200).json(items);
  });

  app.get("/api/restaurants/:id/reviews", (req, res) => {
    const restaurantId = req.params.id;
    const restReviews = reviews.filter(rev => rev.restaurantId === restaurantId);
    res.status(200).json(restReviews);
  });

  app.post("/api/restaurants/:id/reviews", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized access: login required." });
      return;
    }
    const restaurantId = req.params.id;
    const rest = RESTAURANTS.find(r => r.id === restaurantId);
    if (!rest) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }

    // Check if user has a delivered order for this restaurant
    const hasDeliveredOrder = orders.some(o => o.userId === user.id && o.restaurantId === restaurantId && o.status === "Delivered");
    if (!hasDeliveredOrder) {
      res.status(400).json({ error: "You can only submit a review after an order is marked as 'Delivered' from this restaurant." });
      return;
    }

    const { rating, text } = req.body;
    const intRating = parseInt(rating);
    if (isNaN(intRating) || intRating < 1 || intRating > 5 || !text || text.trim() === "") {
      res.status(400).json({ error: "Please provide a valid rating (1-5 stars) and review comment." });
      return;
    }

    const newReview: DBReview = {
      id: "rev_" + Date.now(),
      userId: user.id,
      username: user.username,
      restaurantId,
      rating: intRating,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    reviews.push(newReview);
    res.status(201).json(newReview);
  });

  // 4. CART CRUD OPERATIONS WITH PERSISTENCE PER USER
  app.get("/api/cart", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized access: Authentication is required." });
      return;
    }

    // Filter items belonging to this user
    const userCart = cartItems.filter(item => item.userId === user.id);
    
    // Map with rich details of MenuItem
    const richCart = userCart.map(ci => {
      const itemDetail = MENU_ITEMS.find(mi => mi.id === ci.menuItemId);
      return {
        id: ci.id,
        menuItemId: ci.menuItemId,
        quantity: ci.quantity,
        menuItem: itemDetail || {
          id: ci.menuItemId,
          name: "Unknown Item",
          price: 0.0,
          description: "Not available",
          category: ""
        }
      };
    });

    res.status(200).json(richCart);
  });

  app.post("/api/cart", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized. Authentication is required to update cart." });
      return;
    }

    const { menuItemId, quantity } = req.body;
    if (!menuItemId || quantity === undefined) {
      res.status(400).json({ error: "menuItemId and quantity are mandatory." });
      return;
    }

    const itemExists = MENU_ITEMS.find(mi => mi.id === menuItemId);
    if (!itemExists) {
      res.status(404).json({ error: "Menu item does not exist." });
      return;
    }

    const cartKey = `${user.id}:${menuItemId}`;
    const index = cartItems.findIndex(item => item.id === cartKey);

    if (quantity <= 0) {
      // Remove item if quantity is set to 0 or negative
      if (index > -1) {
        cartItems.splice(index, 1);
      }
      res.status(200).json({ message: "Item removed from cart." });
      return;
    }

    if (index > -1) {
      cartItems[index].quantity = quantity;
    } else {
      cartItems.push({
        id: cartKey,
        userId: user.id,
        menuItemId,
        quantity
      });
    }

    res.status(200).json({ message: "Cart updated beautifully." });
  });

  app.delete("/api/cart/:menuItemId", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }

    const cartKey = `${user.id}:${req.params.menuItemId}`;
    const index = cartItems.findIndex(item => item.id === cartKey);

    if (index > -1) {
      cartItems.splice(index, 1);
      res.status(200).json({ message: "Item deleted from cart successfully." });
    } else {
      res.status(404).json({ error: "Item not found in your shopping cart." });
    }
  });

  app.delete("/api/cart", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }

    cartItems = cartItems.filter(item => item.userId !== user.id);
    res.status(200).json({ message: "Shopping cart emptied successfully." });
  });

  // 5. ORDERS & CHECKOUT & MOCK PAYMENT GATEWAY
  app.get("/api/orders", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }

    const userOrders = orders.filter(o => o.userId === user.id);
    
    // Dynamic status generation helper!
    // Transitions order state gracefully based on real-time passage of time after placement
    const updatedUserOrders = userOrders.map(o => {
      const elapsedSec = (Date.now() - new Date(o.createdAt).getTime()) / 1000;
      let calculatedStatus = o.status;

      if ((o.paymentStatus === "Paid" || o.paymentMethod === "COD") && o.status !== "Delivered") {
        if (elapsedSec > 180) {
          calculatedStatus = "Delivered";
        } else if (elapsedSec > 100) {
          calculatedStatus = "Out for Delivery";
        } else if (elapsedSec > 40) {
          calculatedStatus = "Preparing";
        } else {
          calculatedStatus = "Pending";
        }
        o.status = calculatedStatus; // Save persistent updated status
      }
      return o;
    });

    res.status(200).json(updatedUserOrders);
  });

  app.post("/api/orders", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }

    const { restaurantId, deliveryAddress, paymentMethod } = req.body;
    if (!restaurantId) {
      res.status(400).json({ error: "restaurantId is required to check out." });
      return;
    }

    if (!deliveryAddress || deliveryAddress.trim() === "") {
      res.status(400).json({ error: "A valid delivery address is mandatory before placing your order." });
      return;
    }

    // Save address back to user's profile automatically for future checkouts
    user.address = deliveryAddress;

    const rest = RESTAURANTS.find(r => r.id === restaurantId);
    if (!rest) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }

    // Extract user items in cart for this restaurant
    const userCartItems = cartItems.filter(ci => ci.userId === user.id);
    if (userCartItems.length === 0) {
      res.status(400).json({ error: "Your shopping cart is empty." });
      return;
    }

    // Validate that the items actually belong to the restaurant and gather details
    const orderItems: any[] = [];
    let totalPrice = 0;

    for (const ci of userCartItems) {
      const menuItem = MENU_ITEMS.find(mi => mi.id === ci.menuItemId);
      if (!menuItem) continue;

      if (menuItem.restaurantId !== restaurantId) {
        res.status(400).json({ error: `Selected item '${menuItem.name}' does not belong to restaurant '${rest.name}'.` });
        return;
      }

      orderItems.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: ci.quantity
      });

      totalPrice += menuItem.price * ci.quantity;
    }

    if (orderItems.length === 0) {
      res.status(400).json({ error: "No matching menu items found in cart." });
      return;
    }

    const finalMethod = (paymentMethod === "COD") ? "COD" : "Card";

    // Build finalized order object
    const newOrder: DBOrder = {
      id: "ord_" + Math.random().toString(36).substring(2, 9).toUpperCase(),
      userId: user.id,
      restaurantId,
      restaurantName: rest.name,
      items: orderItems,
      totalPrice: Number(totalPrice.toFixed(2)),
      status: finalMethod === "COD" ? "Preparing" : "Pending",
      paymentStatus: "Unpaid",
      paymentMethod: finalMethod,
      deliveryAddress,
      createdAt: new Date().toISOString()
    };

    orders.push(newOrder);

    // Empty user's cart now that order is finalized (waiting for payment)
    cartItems = cartItems.filter(ci => ci.userId !== user.id);

    res.status(201).json(newOrder);
  });

  // MOCK PAYMENT PROCESSOR API ENDPOINT
  app.post("/api/orders/:orderId/pay", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized access." });
      return;
    }

    const order = orders.find(o => o.id === req.params.orderId && o.userId === user.id);
    if (!order) {
      res.status(404).json({ error: "Requested order was not found." });
      return;
    }

    const { cardNumber, cardExpiry, cardCvc } = req.body;

    // Cursory form validation
    if (!cardNumber || !cardExpiry || !cardCvc) {
      res.status(400).json({ error: "Please complete all credit card details to submit payment." });
      return;
    }

    if (cardNumber.replace(/\s/g, "").length < 16) {
      res.status(400).json({ error: "Please supply a valid 16-digit credit card number." });
      return;
    }

    // Simulate standard latency delay before marking order as paid
    setTimeout(() => {
      order.paymentStatus = "Paid";
      order.status = "Preparing";
      // Update placement date to exactly right now so tracking timers start from payment
      order.createdAt = new Date().toISOString();
      
      res.status(200).json({
        message: "Payment successfully authorized and processed!",
        order
      });
    }, 800); // 800ms mock delay
  });

  // --- RESTAURANT OWNER ADMIN ENDPOINTS ---

  app.get("/api/restaurant-admin/owner-status", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(200).json({ isOwner: false });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(200).json({ isOwner: false });
      return;
    }
    const restaurant = RESTAURANTS.find(r => r.id === ownerRel.restaurantId);
    res.status(200).json({
      isOwner: true,
      restaurantId: ownerRel.restaurantId,
      restaurantName: restaurant ? restaurant.name : "Your Restaurant"
    });
  });

  app.get("/api/restaurant-admin/restaurant", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized access: login required." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied. You are not a registered restaurant owner." });
      return;
    }
    const restaurant = RESTAURANTS.find(r => r.id === ownerRel.restaurantId);
    if (!restaurant) {
      res.status(404).json({ error: "Owned restaurant details not found." });
      return;
    }
    res.status(200).json(restaurant);
  });

  app.put("/api/restaurant-admin/restaurant", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const restaurant = RESTAURANTS.find(r => r.id === ownerRel.restaurantId);
    if (!restaurant) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }
    const { name, description, imageUrl, address } = req.body;
    if (name) restaurant.name = name;
    if (description !== undefined) restaurant.description = description;
    if (imageUrl !== undefined) restaurant.imageUrl = imageUrl;
    if (address) restaurant.address = address;

    res.status(200).json(restaurant);
  });

  app.get("/api/restaurant-admin/menu", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const items = MENU_ITEMS.filter(it => it.restaurantId === ownerRel.restaurantId);
    res.status(200).json(items);
  });

  app.post("/api/restaurant-admin/menu", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const { name, description, price, category } = req.body;
    if (!name || price === undefined || !category) {
      res.status(400).json({ error: "Name, price and category are mandatory." });
      return;
    }
    const newItem: DBMenuItem = {
      id: "menu_" + Date.now() + "_" + Math.random().toString(36).substring(2, 5),
      restaurantId: ownerRel.restaurantId,
      name,
      description: description || "",
      price: parseFloat(price),
      category
    };
    MENU_ITEMS.push(newItem);
    res.status(201).json(newItem);
  });

  app.put("/api/restaurant-admin/menu/:id", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const item = MENU_ITEMS.find(it => it.id === req.params.id && it.restaurantId === ownerRel.restaurantId);
    if (!item) {
      res.status(404).json({ error: "Menu item not found under your restaurant catalog." });
      return;
    }
    const { name, description, price, category } = req.body;
    if (name !== undefined) item.name = name;
    if (description !== undefined) item.description = description;
    if (price !== undefined) item.price = parseFloat(price);
    if (category !== undefined) item.category = category;

    res.status(200).json(item);
  });

  app.delete("/api/restaurant-admin/menu/:id", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const idx = MENU_ITEMS.findIndex(it => it.id === req.params.id && it.restaurantId === ownerRel.restaurantId);
    if (idx === -1) {
      res.status(404).json({ error: "Menu item not found under your restaurant catalog." });
      return;
    }
    MENU_ITEMS.splice(idx, 1);
    res.status(200).json({ message: "Menu item deleted successfully." });
  });

  app.get("/api/restaurant-admin/orders", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const ownerOrders = orders.filter(o => o.restaurantId === ownerRel.restaurantId);
    res.status(200).json(ownerOrders);
  });

  app.patch("/api/restaurant-admin/orders/:orderId/status", (req, res) => {
    const user = getAuthedUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    const ownerRel = restaurantOwners.find(o => o.userId === user.id);
    if (!ownerRel) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const order = orders.find(o => o.id === req.params.orderId && o.restaurantId === ownerRel.restaurantId);
    if (!order) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    const { status } = req.body;
    if (!status || !["Pending", "Preparing", "Out for Delivery", "Delivered"].includes(status)) {
      res.status(400).json({ error: "A valid status (Pending, Preparing, Out for Delivery, Delivered) is required." });
      return;
    }
    order.status = status as any;
    res.status(200).json(order);
  });

  // Serve static assets from build in production, otherwise run Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening elegantly at http://localhost:${PORT}`);
  });
}

startServer();
