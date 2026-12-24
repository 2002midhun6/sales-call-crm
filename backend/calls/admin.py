from django.contrib import admin

from .models import Call, Caller


class CallInline(admin.TabularInline):
    model = Call
    extra = 0
    fields = ["received_at", "agent", "outcome", "conversation", "handled"]
    readonly_fields = ["received_at"]


@admin.register(Caller)
class CallerAdmin(admin.ModelAdmin):
    list_display = ["name", "phone", "location", "source", "course_interest", "updated_at"]
    list_filter = ["source"]
    search_fields = ["name", "phone", "email", "location"]
    inlines = [CallInline]


@admin.register(Call)
class CallAdmin(admin.ModelAdmin):
    list_display = ["caller", "received_at", "agent", "outcome", "handled", "is_first_call"]
    list_filter = ["handled", "outcome", "is_first_call"]
    search_fields = ["caller__name", "caller__phone", "conversation"]
