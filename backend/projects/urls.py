from django.urls import path
from .views import ProjectListCreateView, ProjectDetailView,TaskListCreateView,TaskDetailView,ProjectMemberAddView,ProjectMemberRemoveView,DashboardStatsView

urlpatterns = [
    path('', ProjectListCreateView.as_view(), name='project-list-create'),
    path('<int:pk>/', ProjectDetailView.as_view(), name='project-detail'),
    path('<int:pk>/tasks/',TaskListCreateView.as_view(),name='task-list-create'),
    path('tasks/<int:pk>/',TaskDetailView.as_view(),name='task-detail'),
    path(
    '<int:pk>/members/',
    ProjectMemberAddView.as_view(),
    name='project-member-add'
    ),
path(
    '<int:pk>/members/<int:user_id>/',
    ProjectMemberRemoveView.as_view(),
    name='project-member-remove'
),
path(
    'dashboard/',
    DashboardStatsView.as_view(),
    name='dashboard-stats'
),
]