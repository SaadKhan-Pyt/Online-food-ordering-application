from django.urls import path, include
from .views import (
    RegisterView, CustomLoginView, ProfileView,
    RestaurantListView, MenuItemListView, CartView,
    CartItemDeleteView, OrderListCreateView, MockPaymentView,
    ReviewListCreateView
)

urlpatterns = [
    # Authentication & Profile
    path('api/auth/register/', RegisterView.as_view(), name='auth_register'),
    path('api/auth/login/', CustomLoginView.as_view(), name='auth_login'),
    path('api/auth/profile/', ProfileView.as_view(), name='auth_profile'),

    # Restaurants Directory
    path('api/restaurants/', RestaurantListView.as_view(), name='restaurant_list'),
    path('api/restaurants/<int:restaurant_id>/menu/', MenuItemListView.as_view(), name='restaurant_menu'),
    path('api/restaurants/<int:restaurant_id>/reviews/', ReviewListCreateView.as_view(), name='restaurant_reviews'),

    # Cart CRUD
    path('api/cart/', CartView.as_view(), name='cart_detail_and_update'),
    path('api/cart/items/<int:item_id>/', CartItemDeleteView.as_view(), name='cart_item_delete'),

    # Orders & Checkout
    path('api/orders/', OrderListCreateView.as_view(), name='order_list_create'),
    path('api/orders/<int:order_id>/pay/', MockPaymentView.as_view(), name='mock_payment'),

    # Restaurant Owner Admin panel routes
    path('api/restaurant-admin/', include('django_backend.restaurant_admin.urls')),
]
