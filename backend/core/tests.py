
from django.test import TestCase
from django.contrib.auth import get_user_model

from projects.models import Project, ProjectMember
from core.authorization import authorize, get_visible_projects


User = get_user_model()


class ProjectAuthorizationTests(TestCase):

    def setUp(self):
        self.owner = User.objects.create_user(
            email="owner@example.com",
            password="TestPassword123!"
        )

        self.member = User.objects.create_user(
            email="member@example.com",
            password="TestPassword123!"
        )

        self.outsider = User.objects.create_user(
            email="outsider@example.com",
            password="TestPassword123!"
        )

        self.project = Project.objects.create(
            name="Test Project",
            description="Project for authorization tests",
            owner=self.owner
        )

        ProjectMember.objects.create(
            project=self.project,
            user=self.owner
        )

        ProjectMember.objects.create(
            project=self.project,
            user=self.member
        )

    def test_owner_can_update_project(self):
        self.assertTrue(
            authorize(self.owner, "update", self.project)
        )

    def test_member_cannot_update_project(self):
        self.assertFalse(
            authorize(self.member, "update", self.project)
        )

    def test_non_member_cannot_view_project(self):
        self.assertFalse(
            authorize(self.outsider, "view", self.project)
        )

    def test_only_members_can_see_project(self):
        visible_projects = get_visible_projects(self.member)

        self.assertIn(self.project, visible_projects)

        outsider_projects = get_visible_projects(self.outsider)

        self.assertNotIn(self.project, outsider_projects)
