from datetime import timedelta

from django.conf import settings
from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Call, Caller, normalize_phone
from .serializers import (
    CallerDetailSerializer,
    CallerSerializer,
    CallSerializer,
    CallWithCallerSerializer,
)

# Field names different phone systems use for the caller's number.
PHONE_FIELDS = ["phone", "From", "from", "CallFrom", "caller", "caller_id", "msisdn"]


@api_view(["GET"])
def meta(request):
    """Dropdown options for the frontend."""
    return Response({
        "sources": [{"value": v, "label": l} for v, l in Caller.SOURCE_CHOICES],
        "outcomes": [{"value": v, "label": l} for v, l in Call.OUTCOME_CHOICES],
    })


@api_view(["GET", "POST"])
def incoming_call(request):
    """Webhook for the phone system: called the moment a call comes in.

    Accepts JSON, form data or query parameters, so most providers
    (Exotel, Twilio, Knowlarity, ...) can point straight at it.
    """
    token = settings.CALL_WEBHOOK_TOKEN
    if token and token not in (
        request.headers.get("X-Webhook-Token"),
        request.query_params.get("token"),
    ):
        return Response({"detail": "Invalid webhook token"}, status=status.HTTP_403_FORBIDDEN)

    body = request.data
    if hasattr(body, "dict"):  # form-encoded QueryDict -> plain values, not lists
        body = body.dict()
    data = {**request.query_params.dict(), **(body if isinstance(body, dict) else {})}
    raw = next((data[f] for f in PHONE_FIELDS if data.get(f)), "")
    phone = normalize_phone(raw)
    if len(phone) < 6:
        return Response({"detail": "A valid caller phone number is required"},
                        status=status.HTTP_400_BAD_REQUEST)

    caller, created = Caller.objects.get_or_create(phone=phone)
    is_first_call = created or not caller.calls.exists()
    call = Call.objects.create(caller=caller, is_first_call=is_first_call)
    caller.save(update_fields=["updated_at"])  # bump to top of the callers list
    return Response(CallWithCallerSerializer(call).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
def pending_calls(request):
    """Calls that came in recently and nobody has saved yet: shown as popups."""
    since = timezone.now() - timedelta(minutes=settings.CALL_POPUP_MINUTES)
    calls = (Call.objects.filter(handled=False, received_at__gte=since)
             .select_related("caller").order_by("received_at"))
    return Response(CallWithCallerSerializer(calls, many=True).data)


@api_view(["GET"])
def recent_calls(request):
    calls = Call.objects.select_related("caller")[:100]
    return Response(CallWithCallerSerializer(calls, many=True).data)


class CallDetail(generics.RetrieveUpdateAPIView):
    queryset = Call.objects.select_related("caller")
    http_method_names = ["get", "patch"]

    def get_serializer_class(self):
        return CallWithCallerSerializer if self.request.method == "GET" else CallSerializer

    def update(self, request, *args, **kwargs):
        super().update(request, *args, **kwargs)
        return Response(CallWithCallerSerializer(self.get_object()).data)


class CallerList(generics.ListAPIView):
    serializer_class = CallerSerializer

    def get_queryset(self):
        qs = Caller.objects.all()
        q = self.request.query_params.get("search", "").strip()
        if q:
            digits = normalize_phone(q)
            match = Q(name__icontains=q) | Q(location__icontains=q) | Q(email__icontains=q)
            if digits:
                match |= Q(phone__contains=digits)
            qs = qs.filter(match)
        return qs[:200]


class CallerDetail(generics.RetrieveUpdateAPIView):
    queryset = Caller.objects.all()
    serializer_class = CallerDetailSerializer
    http_method_names = ["get", "patch"]
