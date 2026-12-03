
from rest_framework import serializers
from .models import Project, Task, ProjectMember


class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = [
            'id',
            'name',
            'description',
            'owner',
            'created_at',
            'updated_at'
        ]
        read_only_fields = [
            'id',
            'owner',
            'created_at',
            'updated_at'
        ]


class TaskSerializer(serializers.ModelSerializer):

    class Meta:
        model = Task
        fields = [
            'id',
            'project',
            'title',
            'description',
            'created_by',
            'assignee',
            'priority',
            'status',
            'due_date',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'project',
            'created_by',
            'created_at',
            'updated_at',
        ]

    def validate(self, attrs):
        # Find the correct project ID.
        if self.instance:
            project_id = self.instance.project_id
        else:
            project_id = self.context['view'].kwargs['pk']

        # Keep the existing assignee during partial updates.
        assignee = attrs.get(
            'assignee',
            self.instance.assignee if self.instance else None
        )

        # Assignee must belong to this project.
        if assignee:
            is_member = ProjectMember.objects.filter(
                project_id=project_id,
                user=assignee
            ).exists()

            if not is_member:
                raise serializers.ValidationError({
                    'assignee': 'Assignee must be a member of this project.'
                })

        # Check task completion requirements.
        status = attrs.get(
            'status',
            self.instance.status if self.instance else Task.Status.TODO
        )

        title = attrs.get(
            'title',
            self.instance.title if self.instance else ''
        )

        description = attrs.get(
            'description',
            self.instance.description if self.instance else ''
        )

        if status == Task.Status.COMPLETED:
            if not assignee or not title.strip() or not description.strip():
                raise serializers.ValidationError(
                    'A task needs an assignee, title and description before completion.'
                )

        return attrs
