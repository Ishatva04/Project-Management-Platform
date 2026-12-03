
# WorkSpace - Project Management Platform

A full-stack project management application built using Django REST Framework and React.

## Tech Stack

### Backend
- Python
- Django
- Django REST Framework
- JWT Authentication
- PostgreSQL / SQLite
- JSON-based Policy-Based Access Control (PBAC)

### Frontend
- React
- Vite
- JavaScript
- Axios
- React Router

### DevOps
- Docker
- Docker Compose

## Features

- User registration and login
- JWT access and refresh tokens
- Secure password hashing
- Project creation, editing and deletion
- Project member management
- Task creation and assignment
- Task editing and deletion
- Task status and priority management
- Task search and filtering
- Dashboard statistics
- Pagination
- Centralized JSON-based PBAC authorization

## Local Development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Backend URL: http://127.0.0.1:8000/

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173/

## Docker Setup

Create your environment configuration and start the services:

```bash
docker compose up --build
```

The application will be available at:

- Frontend: http://localhost:5173/
- Backend: http://localhost:8000/

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/register/` | Register |
| POST | `/api/token/` | Login |
| POST | `/api/token/refresh/` | Refresh JWT |
| POST | `/api/logout/` | Logout |
| GET, POST | `/api/projects/` | List and create projects |
| GET, PATCH, DELETE | `/api/projects/<id>/` | Project details |
| GET, POST | `/api/projects/<id>/tasks/` | List and create tasks |
| GET, PATCH, DELETE | `/api/projects/tasks/<id>/` | Task details |
| GET, POST | `/api/projects/<id>/members/` | List and add members |
| DELETE | `/api/projects/<id>/members/<user_id>/` | Remove member |
| GET | `/api/projects/dashboard/` | Dashboard statistics |

## Authorization

The application uses centralized Policy-Based Access Control.

Policies are configured in `backend/core/policies.json` and evaluated by the authorization service.

Examples:
- Only project owners can update or delete projects.
- Only project members can view project tasks.
- Only task creators or assignees can update tasks.
- Only project owners can delete Todo tasks.

## Tests

Run backend tests:

```bash
python backend/manage.py test
```

## Environment Variables

See `.env.example` for the configuration variables required by Docker and deployment.

## License

This project was developed as a full-stack engineering assessment.
