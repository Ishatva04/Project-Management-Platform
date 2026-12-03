
from django.contrib.auth import get_user_model
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Project, ProjectMember, Task
from .pagination import TaskPagination
from .serializers import ProjectSerializer, TaskSerializer
from .services import create_project, create_task

from core.authorization import authorize, get_visible_projects
from core.permissions import ProjectObjectPermission, TaskObjectPermission


User = get_user_model()


class ProjectListCreateView(generics.ListCreateAPIView):
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return get_visible_projects(self.request.user)

    def perform_create(self, serializer):
        serializer.instance = create_project(
            owner=self.request.user,
            name=serializer.validated_data['name'],
            description=serializer.validated_data.get('description', '')
        )


class ProjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated, ProjectObjectPermission]

    def get_queryset(self):
        return get_visible_projects(self.request.user)


class TaskListCreateView(generics.ListCreateAPIView):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'due_date', 'priority', 'status']
    ordering = ['-created_at']

    pagination_class = TaskPagination

    def get_project(self):
        return get_object_or_404(
            get_visible_projects(self.request.user),
            id=self.kwargs['pk']
        )

    def get_queryset(self):
        project = self.get_project()
        queryset = Task.objects.filter(project=project)

        status_filter = self.request.query_params.get('status')
        priority_filter = self.request.query_params.get('priority')

        if status_filter:
            queryset = queryset.filter(status=status_filter.upper())

        if priority_filter:
            queryset = queryset.filter(priority=priority_filter.upper())

        return queryset

    def perform_create(self, serializer):
        project = self.get_project()

        if not authorize(self.request.user, "create", project):
            raise PermissionDenied(
                "You are not allowed to create tasks in this project."
            )

        serializer.instance = create_task(
            project=project,
            creator=self.request.user,
            validated_data=serializer.validated_data
        )


class TaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, TaskObjectPermission]

    def get_queryset(self):
        return Task.objects.filter(
            project__in=get_visible_projects(self.request.user)
        )

    @transaction.atomic
    def perform_update(self, serializer):
        instance = serializer.instance

        new_status = serializer.validated_data.get(
            'status',
            instance.status
        )

        if new_status == Task.Status.COMPLETED:
            # Validate the updated values before saving.
            updated_values = {
                'assignee': serializer.validated_data.get(
                    'assignee', instance.assignee
                ),
                'title': serializer.validated_data.get(
                    'title', instance.title
                ),
                'description': serializer.validated_data.get(
                    'description', instance.description
                ),
            }

            # Temporarily apply values for the authorization policy.
            original_values = {
                'assignee': instance.assignee,
                'title': instance.title,
                'description': instance.description,
            }

            instance.assignee = updated_values['assignee']
            instance.title = updated_values['title']
            instance.description = updated_values['description']

            try:
                allowed = authorize(
                    self.request.user,
                    "complete",
                    instance
                )
            finally:
                # Restore the original in-memory values.
                instance.assignee = original_values['assignee']
                instance.title = original_values['title']
                instance.description = original_values['description']

            if not allowed:
                raise PermissionDenied(
                    "A task must have an assignee and all required "
                    "information before completion."
                )

        serializer.save()


class ProjectMemberAddView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        project = get_object_or_404(
            get_visible_projects(request.user),
            id=pk
        )

        members = ProjectMember.objects.filter(
            project=project
        ).select_related("user")

        return Response([
            {
                "id": member.user.id,
                "email": member.user.email
            }
            for member in members
        ])

    def post(self, request, pk):
        project = get_object_or_404(
            get_visible_projects(request.user),
            id=pk
        )

        if not authorize(request.user, "add_member", project):
            raise PermissionDenied(
                "Only the project owner can add members."
            )

        email = request.data.get("email")

        if not email:
            return Response(
                {"error": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = get_object_or_404(User, email=email)

        membership, created = ProjectMember.objects.get_or_create(
            project=project,
            user=user
        )

        return Response(
            {
                "message": (
                    "Member added successfully."
                    if created else "User is already a member."
                ),
                "user_id": user.id,
                "email": user.email
            },
            status=(
                status.HTTP_201_CREATED
                if created else status.HTTP_200_OK
            )
        )


class ProjectMemberRemoveView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk, user_id):
        project = get_object_or_404(
            get_visible_projects(request.user),
            id=pk
        )

        if not authorize(request.user, "remove_member", project):
            raise PermissionDenied(
                "Only the project owner can remove members."
            )

        if project.owner_id == user_id:
            return Response(
                {"error": "The project owner cannot be removed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        membership = get_object_or_404(
            ProjectMember,
            project=project,
            user_id=user_id
        )

        membership.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        projects = get_visible_projects(request.user)
        tasks = Task.objects.filter(project__in=projects)

        total_projects = projects.count()
        total_tasks = tasks.count()

        completed_tasks = tasks.filter(
            status=Task.Status.COMPLETED
        ).count()

        pending_tasks = tasks.filter(
            status=Task.Status.TODO
        ).count()

        active_projects = projects.filter(
            tasks__status=Task.Status.IN_PROGRESS
        ).distinct().count()

        return Response({
            "total_projects": total_projects,
            "active_projects": active_projects,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "pending_tasks": pending_tasks
        })
