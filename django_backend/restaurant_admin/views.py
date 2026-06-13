from rest_framework import viewsets, permissions, status, generics, views
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django_backend.models import MenuItem, Order
from .models import RestaurantOwner
from .serializers import MenuItemSerializer, AdminOrderSerializer

class OwnerMenuItemViewSet(viewsets.ModelViewSet):
    """
    A viewset that allows restaurant owners to view, add, edit, and delete items from their own restaurant menu only.
    """
    serializer_class = MenuItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        owner = get_object_or_404(RestaurantOwner, user=self.request.user)
        return MenuItem.objects.filter(restaurant=owner.restaurant)

    def perform_create(self, serializer):
        owner = get_object_or_404(RestaurantOwner, user=self.request.user)
        serializer.save(restaurant=owner.restaurant)


class OwnerOrderListView(generics.ListAPIView):
    """
    API endpoint for restaurant owners to view new and historical orders for their restaurant.
    """
    serializer_class = AdminOrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        owner = get_object_or_404(RestaurantOwner, user=self.request.user)
        return Order.objects.filter(restaurant=owner.restaurant).order_by('-created_at')


class OwnerOrderUpdateStatusView(views.APIView):
    """
    API endpoint for restaurant owners to update the status of orders (e.g. Preparing, Out for Delivery, Delivered).
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, order_id):
        owner = get_object_or_404(RestaurantOwner, user=request.user)
        order = get_object_or_404(Order, id=order_id, restaurant=owner.restaurant)
        
        status_val = request.data.get('status')
        if not status_val or status_val not in ['Pending', 'Preparing', 'Out for Delivery', 'Delivered']:
            return Response({"error": f"Invalid order status '{status_val}'. Choose from Pending, Preparing, Out for Delivery, Delivered."}, status=status.HTTP_400_BAD_REQUEST)
        
        order.status = status_val
        order.save()
        
        serializer = AdminOrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_200_OK)
