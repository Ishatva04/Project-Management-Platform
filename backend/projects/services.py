from django.db import transaction
from .models import Project, ProjectMember, Task
from rest_framework import serializers


@transaction.atomic
def create_project(*, owner, name, description):
    project = Project.objects.create(
        owner=owner,
        name=name,
        description=description
    )

    ProjectMember.objects.create(
        project=project,
        user=owner
    )

    return project

@transaction.atomic
def create_task(*, project, creator, validated_data):
    task = Task.objects.create(
        project=project,
        created_by=creator,
        **validated_data
    )

    return task