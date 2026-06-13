from rest_framework import status, views, permissions, generics
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from .models import Profile, Restaurant, MenuItem, Cart, CartItem, Order, OrderItem, Review
from .serializers import (
    UserRegisterSerializer, ProfileSerializer, RestaurantSerializer,
    MenuItemSerializer, CartItemSerializer, CartSerializer, OrderSerializer,
    ReviewSerializer
)
import time

class RegisterView(generics.CreateAPIView):
    """
    Handles register post submissions and assigns immediate Auth Token.
    """
    serializer_class = UserRegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        user = serializer.save()
        token, created = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': {
                'username': user.username,
                'email': user.email
            }
        }, status=status.HTTP_201_CREATED)


class CustomLoginView(ObtainAuthToken):
    """
    Extends standard DRF Login view to return additional user details.
    """
    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        user = serializer.validated_data['user']
        token, created = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email
            }
        }, status=status.HTTP_200_OK)


class ProfileView(views.APIView):
    """
    Retrieves and updates extended profile fields for registered users.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = get_object_or_404(Profile, user=request.user)
        serializer = ProfileSerializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        profile = get_object_or_404(Profile, user=request.user)
        serializer = ProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RestaurantListView(generics.ListAPIView):
    """
    Returns restaurant entries in catalog.
    """
    queryset = Restaurant.objects.all()
    serializer_class = RestaurantSerializer
    permission_classes = [permissions.AllowAny]


class MenuItemListView(views.APIView):
    """
    Returns menu items linked to the requested restaurant.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, restaurant_id):
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        items = MenuItem.objects.filter(restaurant=restaurant)
        serializer = MenuItemSerializer(items, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class CartView(views.APIView):
    """
    Retrieves, updates quantities, and processes item deletion within user carts.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_cart(self, user):
        cart, created = Cart.objects.get_or_create(user=user)
        return cart

    def get(self, request):
        cart = self.get_cart(request.user)
        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        """
        Add or update items inside user's shopping cart.
        """
        cart = self.get_cart(request.user)
        menu_item_id = request.data.get('menu_item')
        quantity = int(request.data.get('quantity', 1))

        if not menu_item_id:
            return Response({"error": "Menu item ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        menu_item = get_object_or_404(MenuItem, id=menu_item_id)
        
        if quantity <= 0:
            CartItem.objects.filter(cart=cart, menu_item=menu_item).delete()
            return Response({"message": "Item deleted from shopping cart."}, status=status.HTTP_200_OK)

        cart_item, created = CartItem.objects.get_or_create(cart=cart, menu_item=menu_item)
        cart_item.quantity = quantity
        cart_item.save()

        return Response({"message": "Shopping cart items updated successfully."}, status=status.HTTP_200_OK)


class CartItemDeleteView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, item_id):
        cart_item = get_object_or_404(CartItem, id=item_id, cart__user=request.user)
        cart_item.delete()
        return Response({"message": "Item successfully deleted from cart."}, status=status.HTTP_200_OK)


class OrderListCreateView(views.APIView):
    """
    Handles listings and creation/finalization of orders.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).order_by('-created_at')
        serializer = OrderSerializer(orders, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        """
        Main Checkout finalizer endpoint. Validates cart items, snatches static address,
        creates Order model objects, and flushes cart contents.
        """
        restaurant_id = request.data.get('restaurant')
        delivery_address = request.data.get('delivery_address')

        if not restaurant_id or not delivery_address:
            return Response({"error": "Please provide restaurant_id and delivery address."}, status=status.HTTP_400_BAD_REQUEST)

        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        cart, created = Cart.objects.get_or_create(user=request.user)
        cart_items = CartItem.objects.filter(cart=cart)

        if not cart_items.exists():
            return Response({"error": "Your shopping cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        # Calculate Total Price and create Order
        total_price = 0.00
        for item in cart_items:
            if item.menu_item.restaurant != restaurant:
                return Response({"error": f"Item '{item.menu_item.name}' cannot be ordered with this restaurant selection."}, status=status.HTTP_400_BAD_REQUEST)
            total_price += float(item.menu_item.price) * item.quantity

        order = Order.objects.create(
            user=request.user,
            restaurant=restaurant,
            delivery_address=delivery_address,
            total_price=total_price,
            status='Pending',
            payment_status='Unpaid'
        )

        # Snapshot order items to frozen OrderItems table
        for item in cart_items:
            OrderItem.objects.create(
                order=order,
                menu_item=item.menu_item,
                price_at_purchase=item.menu_item.price,
                quantity=item.quantity
            )

        # Flush cart upon check out completion
        cart_items.delete()

        # Save address directly in profile for immediate persistence
        profile, p_created = Profile.objects.get_or_create(user=request.user)
        profile.address = delivery_address
        profile.save()

        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MockPaymentView(views.APIView):
    """
    Educational simulated API view with standard input validations, simulated latencies,
    and transition of Order status parameters in Django.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, order_id):
        order = get_object_or_404(Order, id=order_id, user=request.user)
        card_number = request.data.get('card_number')
        expiry = request.data.get('expiry')
        cvc = request.data.get('cvc')

        if not card_number or not expiry or not cvc:
            return Response({"error": "Missing credit card parameters (card_number, expiry, cvc)."}, status=status.HTTP_400_BAD_REQUEST)

        if len(card_number.replace(" ", "")) < 16:
            return Response({"error": "A 16-digit valid credit card number structure is required."}, status=status.HTTP_400_BAD_REQUEST)

        # Simulate credit card authorization delays
        time.sleep(0.5)

        order.payment_status = 'Paid'
        order.status = 'Preparing'
        order.save()

        return Response({
            "message": "Payment simulation succeeded. Order is now being prepared!",
            "order_id": order.id,
            "payment_status": order.payment_status,
            "status": order.status
        }, status=status.HTTP_200_OK)


class ReviewListCreateView(views.APIView):
    """
    Retrieves reviews for a specific restaurant, or lets an authenticated user submit a review
    if they have at least one 'Delivered' order from that restaurant.
    """
    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get(self, request, restaurant_id):
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        reviews = Review.objects.filter(restaurant=restaurant).order_by('-created_at')
        serializer = ReviewSerializer(reviews, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, restaurant_id):
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        
        # Verify the user has a delivered order for this restaurant
        has_delivered_order = Order.objects.filter(
            user=request.user,
            restaurant=restaurant,
            status='Delivered'
        ).exists()

        if not has_delivered_order:
            return Response(
                {"error": "You can only submit a review after an order is marked as 'Delivered' from this restaurant."},
                status=status.HTTP_400_BAD_REQUEST
            )

        rating = request.data.get('rating')
        text = request.data.get('text')

        if rating is None or not text:
            return Response(
                {"error": "Both rating and text are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            rating = int(rating)
            if rating < 1 or rating > 5:
                raise ValueError()
        except ValueError:
            return Response(
                {"error": "Rating must be an integer between 1 and 5."},
                status=status.HTTP_400_BAD_REQUEST
            )

        review = Review.objects.create(
            user=request.user,
            restaurant=restaurant,
            rating=rating,
            text=text
        )

        serializer = ReviewSerializer(review)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

