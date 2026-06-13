from django.db import models
from django.contrib.auth.models import User

class Profile(models.Model):
    """
    Extends default Django User model.
    Includes nullable/blank address field as requested for Post-Signup Address Management.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField(blank=True, null=True) # Optional at signup, filled upon checking out

    def __str__(self):
        return f"{self.user.username}'s Profile"


class Restaurant(models.Model):
    """
    Represents dining establishments in the system.
    """
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    image_url = models.URLField(max_length=1000, blank=True)
    address = models.CharField(max_length=512)

    def __str__(self):
        return self.name


class MenuItem(models.Model):
    """
    Items available on a restaurant's menu.
    """
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='menu_items')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    category = models.CharField(max_length=100) # e.g. Pasta, Pizza, Drinks

    def __str__(self):
        return f"{self.name} ({self.restaurant.name})"


class Cart(models.Model):
    """
    An active shopping cart associated with an authenticated User.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='cart')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Cart for user: {self.user.username}"


class CartItem(models.Model):
    """
    Items actively held in a shopping cart with desired quantities.
    """
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    menu_item = models.ForeignKey(MenuItem, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)

    def __str__(self):
        return f"{self.quantity} x {self.menu_item.name} inside cart"


class Order(models.Model):
    """
    Finalized order checkouts. Stores static address snapshots and tracking status.
    """
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Preparing', 'Preparing'),
        ('Out for Delivery', 'Out for Delivery'),
        ('Delivered', 'Delivered'),
    ]

    PAYMENT_STATUS_CHOICES = [
        ('Unpaid', 'Unpaid'),
        ('Paid', 'Paid'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='orders')
    restaurant = models.ForeignKey(Restaurant, on_delete=models.PROTECT, related_name='orders')
    
    # State tracking
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='Pending')
    payment_status = models.CharField(max_length=30, choices=PAYMENT_STATUS_CHOICES, default='Unpaid')
    
    # Storing frozen address captured during checkout
    delivery_address = models.TextField()
    total_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order #{self.id} by {self.user.username} - {self.status}"


class OrderItem(models.Model):
    """
    Frozens snapshots of purchased menu item price and quantity at purchase time.
    """
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    menu_item = models.ForeignKey(MenuItem, on_delete=models.PROTECT)
    price_at_purchase = models.DecimalField(max_digits=8, decimal_places=2) # Snapshotted price
    quantity = models.PositiveIntegerField()

    def __str__(self):
        return f"{self.quantity} x {self.menu_item.name} in Order #{self.order.id}"


class Review(models.Model):
    """
    A user-submitted review and rating (1-5 stars) for a restaurant.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews')
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveIntegerField() # 1 to 5 stars
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Review ({self.rating}/5) for {self.restaurant.name} by {self.user.username}"

