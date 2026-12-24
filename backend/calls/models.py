import re

from django.db import models


def normalize_phone(raw):
    """Keep digits only, and the last 10 so +91 98765 43210 and 09876543210 match."""
    digits = re.sub(r"\D", "", raw or "")
    return digits[-10:] if len(digits) > 10 else digits


class Caller(models.Model):
    SOURCE_CHOICES = [
        ("webinar", "Webinar"),
        ("instagram", "Instagram"),
        ("facebook", "Facebook"),
        ("youtube", "YouTube"),
        ("google", "Google search"),
        ("website", "Website"),
        ("referral", "Friend / referral"),
        ("walk_in", "Walk-in"),
        ("other", "Other"),
    ]

    phone = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=120, blank=True)
    email = models.EmailField(blank=True)
    location = models.CharField(max_length=120, blank=True)
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, blank=True)
    source_detail = models.CharField(
        max_length=200, blank=True, help_text="e.g. which webinar, who referred them"
    )
    course_interest = models.CharField(max_length=120, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.name or 'Unknown'} ({self.phone})"


class Call(models.Model):
    OUTCOME_CHOICES = [
        ("interested", "Interested"),
        ("follow_up", "Needs follow-up"),
        ("enrolled", "Enrolled"),
        ("not_interested", "Not interested"),
        ("wrong_number", "Wrong number"),
        ("other", "Other"),
    ]

    caller = models.ForeignKey(Caller, on_delete=models.CASCADE, related_name="calls")
    is_first_call = models.BooleanField(default=False)
    received_at = models.DateTimeField(auto_now_add=True)
    agent = models.CharField(max_length=80, blank=True)
    conversation = models.TextField(blank=True)
    outcome = models.CharField(max_length=20, choices=OUTCOME_CHOICES, blank=True)
    follow_up_date = models.DateField(null=True, blank=True)
    handled = models.BooleanField(default=False, help_text="Saved by an agent")

    class Meta:
        ordering = ["-received_at"]

    def __str__(self):
        return f"Call from {self.caller} at {self.received_at:%Y-%m-%d %H:%M}"
