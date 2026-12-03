import json
from pathlib import Path

from projects.models import Project, ProjectMember, Task


POLICY_FILE = Path(__file__).with_name("policies.json")


def load_policies():
    with open(POLICY_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def evaluate_condition(user, resource, condition):
    if condition == "is_member":
        return ProjectMember.objects.filter(
            project=resource,
            user=user
        ).exists()

    if condition == "is_owner":
        return resource.owner_id == user.id

    if condition == "is_project_member":
        return ProjectMember.objects.filter(
            project=resource.project,
            user=user
        ).exists()

    if condition == "is_creator_or_assignee":
        return (
            resource.created_by_id == user.id
            or resource.assignee_id == user.id
        )

    if condition == "is_todo_and_project_owner":
        return (
            resource.status == Task.Status.TODO
            and resource.project.owner_id == user.id
        )

    if condition == "has_assignee":
        return resource.assignee_id is not None

    if condition == "has_required_information":
        return (
            bool(resource.title.strip())
            and bool(resource.description.strip())
        )

    return False


def authorize(user, action, resource):
    if not user or not user.is_authenticated:
        return False

    if isinstance(resource, Project):
        resource_type = "Project"
    elif isinstance(resource, Task):
        resource_type = "Task"
    else:
        return False

    policies = load_policies()

    conditions = policies.get(
        resource_type, {}
    ).get(action)

    if not conditions:
        return False

    return all(
        evaluate_condition(user, resource, condition)
        for condition in conditions
    )


def get_visible_projects(user):
    return Project.objects.filter(
        members__user=user
    ).distinct()