"""Django app configuration for npdt"""

from django.apps import AppConfig


class NpdatetimeDjangoConfig(AppConfig):
    """Configuration for the npdt app"""

    default_auto_field = "django.db.models.BigAutoField"
    name = "npdt"
    verbose_name = "Nepali DateTime for Django"

    def ready(self):
        from django.conf import settings
        from django.core.signals import request_started

        from . import calendar_data

        request_started.connect(calendar_data.sync, dispatch_uid="npdt_calendar")
        # A function may need the database, which is not to be used this early.
        if not calendar_data._is_function(getattr(settings, "NPDT_CALENDAR", None)):
            calendar_data.sync()
