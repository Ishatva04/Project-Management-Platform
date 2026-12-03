
from django.test import TestCase
from django.contrib.auth import get_user_model

from .models import Project, ProjectMember, Task
from core.authorization import authorize


User = get_user_model()


class ProjectPBACPermissionTests(TestCase):

    def setUp(self):
        # Create three users.
        self.owner = User.objects.create_user(
            email="owner@example.com",
            password="testpass123"
        )

        self.member = User.objects.create_user(
            email="member@example.com",
            password="testpass123"
        )

        self.outsider = User.objects.create_user(
            email="outsider@example.com",
            password="testpass123"
        )

        # Create a project.
        self.project = Project.objects.create(
            name="Test Project",
            description="Project for PBAC testing",
            owner=self.owner
        )

        # Add owner and member to the project.
        ProjectMember.objects.create(
            project=self.project,
            user=self.owner
        )

        ProjectMember.objects.create(
            project=self.project,
            user=self.member
        )

    def test_only_owner_can_update_and_delete_project(self):
        # Owner can update and delete.
        self.assertTrue(
            authorize(self.owner, "update", self.project)
        )

        self.assertTrue(
            authorize(self.owner, "delete", self.project)
        )

        # Member cannot update or delete.
        self.assertFalse(
            authorize(self.member, "update", self.project)
        )

        self.assertFalse(
            authorize(self.member, "delete", self.project)
        )

    def test_only_project_members_can_create_tasks(self):
        # Owner and member can create tasks.
        self.assertTrue(
            authorize(self.owner, "create", self.project)
        )

        self.assertTrue(
            authorize(self.member, "create", self.project)
        )

        # Outsider cannot create tasks.
        self.assertFalse(
            authorize(self.outsider, "create", self.project)
        )

    def test_only_creator_or_assignee_can_update_task(self):
        task = Task.objects.create(
            project=self.project,
            title="Test Task",
            description="Testing task update permissions",
            created_by=self.owner,
            assignee=self.member
        )

        # Creator can update.
        self.assertTrue(
            authorize(self.owner, "update", task)
        )

        # Assignee can update.
        self.assertTrue(
            authorize(self.member, "update", task)
        )

        # Outsider cannot update.
        self.assertFalse(
            authorize(self.outsider, "update", task)
        )

    def test_only_project_owner_can_delete_todo_task(self):
        task = Task.objects.create(
            project=self.project,
            title="Delete Test",
            description="Testing task deletion",
            created_by=self.owner,
            status=Task.Status.TODO
        )

        # Project owner can delete a TODO task.
        self.assertTrue(
            authorize(self.owner, "delete", task)
        )

        # Member cannot delete it.
        self.assertFalse(
            authorize(self.member, "delete", task)
        )

        # Outsider cannot delete it.
        self.assertFalse(
            authorize(self.outsider, "delete", task)
        )

        # Owner cannot delete a task that is IN_PROGRESS.
        task.status = Task.Status.IN_PROGRESS

        self.assertFalse(
            authorize(self.owner, "delete", task)
        )

    def test_task_completion_requires_assignee_and_required_information(self):
        task = Task.objects.create(
            project=self.project,
            title="Complete Test",
            description="Testing completion requirements",
            created_by=self.owner,
            assignee=self.member
        )

        # Task has assignee, title and description.
        self.assertTrue(
            authorize(self.owner, "complete", task)
        )

        # Task without an assignee cannot be completed.
        task.assignee = None

        self.assertFalse(
            authorize(self.owner, "complete", task)
        )

        # Restore assignee but remove description.
        task.assignee = self.member
        task.description = ""

        self.assertFalse(
            authorize(self.owner, "complete", task)
        )

        # Restore description but remove title.
        task.description = "Valid description"
        task.title = ""

        self.assertFalse(
            authorize(self.owner, "complete", task)
        )
