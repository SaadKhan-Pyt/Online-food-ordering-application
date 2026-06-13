from django.db import models
from django.contrib.auth.models import User
from django_backend.models import Restaurant

class RestaurantOwner(models.Model):
    """
    Links a User to a Restaurant, indicating they have owner/admin rights for it.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='restaurant_owner')
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='owners')

    def __str__(self):
        return f"{self.user.username} - Owner of {self.restaurant.name}"
