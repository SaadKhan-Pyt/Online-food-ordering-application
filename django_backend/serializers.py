from rest_framework import serializers
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from .models import Profile, Restaurant, MenuItem, Cart, CartItem, Order, OrderItem, Review
import re

class UserRegisterSerializer(serializers.ModelSerializer):
    """
    Serializes signup fields and handles customized validation (matching email structures,
    matching and securing password structures on default django security).
    """
    password = serializers.CharField(write_only=True, min_length=6, style={'input_type': 'password'})
    password_confirm = serializers.CharField(write_only=True, style={'input_type': 'password'})
    phone_number = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm', 'phone_number']

    def validate_email(self, value):
        """Ensure standard academic email structure format validation."""
        email_regex = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
        if not re.match(email_regex, value):
            raise serializers.ValidationError("Please supply a valid structured email address (e.g. user@domain.com).")
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email registration already exists.")
        return value

    def validate(self, data):
        """Cross-validation check for user password equality match."""
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "The password fields must match exactly."})
        return data

    def create(self, validated_data):
        """Creates the User and attaches their extended blank profile (ready for address management)."""
        validated_data.pop('password_confirm')
        phone_number = validated_data.pop('phone_number', '')
        
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password']
        )
        # Seed Profile table linked to User
        Profile.objects.create(user=user, phone_number=phone_number, address="")
        return user


class ProfileSerializer(serializers.ModelSerializer):
    """
    Serializes user profile information including nullable address details.
    """
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = Profile
        fields = ['username', 'email', 'phone_number', 'address']


class RestaurantSerializer(serializers.ModelSerializer):
    class Meta:
        model = Restaurant
        fields = '__all__'


class MenuItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = '__all__'


class CartItemSerializer(serializers.ModelSerializer):
    menu_item_detail = MenuItemSerializer(source='menu_item', read_only=True)

    class Meta:
        model = CartItem
        fields = ['id', 'menu_item', 'menu_item_detail', 'quantity']

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("Shopping quantities must be 1 or greater.")
        return value


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ['id', 'user', 'items']


class OrderItemSerializer(serializers.ModelSerializer):
    menu_item_name = serializers.CharField(source='menu_item.name', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'menu_item', 'menu_item_name', 'price_at_purchase', 'quantity']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'restaurant', 'restaurant_name', 'status', 'payment_status', 'delivery_address', 'total_price', 'items', 'created_at']
        read_only_fields = ['status', 'payment_status', 'total_price', 'created_at']

    def validate_delivery_address(self, value):
        """Ensures checking out has a valid, non-empty physical address string."""
        if not value or len(value.strip()) < 5:
            raise serializers.ValidationError("A full physical delivery address is required to place your order.")
        return value


class ReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Review
        fields = ['id', 'user', 'username', 'restaurant', 'rating', 'text', 'created_at']
        read_only_fields = ['user', 'created_at']

