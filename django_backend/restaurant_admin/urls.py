from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import OwnerMenuItemViewSet, OwnerOrderListView, OwnerOrderUpdateStatusView

router = DefaultRouter()
router.register(r'menu', OwnerMenuItemViewSet, basename='owner-menu-items')

urlpatterns = [
    path('', include(router.urls)),
    path('orders/', OwnerOrderListView.as_view(), name='owner-orders-list'),
    path('orders/<int:order_id>/status/', OwnerOrderUpdateStatusView.as_view(), name='owner-order-update-status'),
]
