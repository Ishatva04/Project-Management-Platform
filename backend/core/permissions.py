from rest_framework.permissions import BasePermission

from .authorization import authorize


class ProjectObjectPermission(BasePermission):

    def has_object_permission(self, request, view, obj):

        action_map = {
            "GET": "view",
            "HEAD": "view",
            "PUT": "update",
            "PATCH": "update",
            "DELETE": "delete",
        }

        action = action_map.get(request.method)

        if action is None:
            return False

        return authorize(request.user, action, obj)


class TaskObjectPermission(BasePermission):

    def has_object_permission(self, request, view, obj):

        action_map = {
            "GET": "view",
            "HEAD": "view",
            "PUT": "update",
            "PATCH": "update",
            "DELETE": "delete",
        }

        action = action_map.get(request.method)

        if action is None:
            return False

        return authorize(request.user, action, obj)