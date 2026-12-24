from rest_framework import serializers

from .models import Call, Caller


class CallerSerializer(serializers.ModelSerializer):
    call_count = serializers.IntegerField(source="calls.count", read_only=True)

    class Meta:
        model = Caller
        fields = [
            "id", "phone", "name", "email", "location", "source", "source_detail",
            "course_interest", "notes", "call_count", "created_at", "updated_at",
        ]
        read_only_fields = ["phone", "created_at", "updated_at"]


class CallSerializer(serializers.ModelSerializer):
    """A call on its own, as it appears in a caller's history."""

    class Meta:
        model = Call
        fields = [
            "id", "is_first_call", "received_at", "agent", "conversation",
            "outcome", "follow_up_date", "handled",
        ]
        read_only_fields = ["is_first_call", "received_at"]


class CallWithCallerSerializer(CallSerializer):
    """A call plus who is calling and their earlier calls: what the popup needs."""

    caller = CallerSerializer(read_only=True)
    previous_calls = serializers.SerializerMethodField()

    class Meta(CallSerializer.Meta):
        fields = CallSerializer.Meta.fields + ["caller", "previous_calls"]

    def get_previous_calls(self, call):
        earlier = call.caller.calls.filter(received_at__lt=call.received_at)
        return CallSerializer(earlier, many=True).data


class CallerDetailSerializer(CallerSerializer):
    calls = CallSerializer(many=True, read_only=True)

    class Meta(CallerSerializer.Meta):
        fields = CallerSerializer.Meta.fields + ["calls"]
