/**
 * TypeScript type definitions for the Online Food Ordering App
 */

export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string;
  address?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  address: string;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  category: string;
}

export interface CartItem {
  id: string; // Composite unique key
  menuItemId: string;
  quantity: number;
  menuItem: MenuItem;
}

export interface OrderItemSnapshot {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  userId: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItemSnapshot[];
  totalPrice: number;
  status: "Pending" | "Preparing" | "Out for Delivery" | "Delivered";
  paymentStatus: "Unpaid" | "Paid";
  paymentMethod: "Card" | "COD";
  deliveryAddress: string;
  createdAt: string;
}
