from django.urls import path

from . import views

urlpatterns = [
    path("meta", views.meta),
    path("calls/incoming", views.incoming_call),
    path("calls/pending", views.pending_calls),
    path("calls", views.recent_calls),
    path("calls/<int:pk>", views.CallDetail.as_view()),
    path("callers", views.CallerList.as_view()),
    path("callers/<int:pk>", views.CallerDetail.as_view()),
]
