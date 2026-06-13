from rest_framework import serializers
from django_backend.models import MenuItem, Order, OrderItem
from .models import RestaurantOwner

class MenuItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = ['id', 'restaurant', 'name', 'description', 'price', 'category']
        read_only_fields = ['restaurant']


class AdminOrderItemSerializer(serializers.ModelSerializer):
    menu_item_name = serializers.CharField(source='menu_item.name', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'menu_item', 'menu_item_name', 'price_at_purchase', 'quantity']


class AdminOrderSerializer(serializers.ModelSerializer):
    items = AdminOrderItemSerializer(many=True, read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'user', 'username', 'restaurant', 'status', 'payment_status', 'delivery_address', 'total_price', 'items', 'created_at']
        read_only_fields = ['id', 'user', 'username', 'restaurant', 'payment_status', 'total_price', 'items', 'created_at']
