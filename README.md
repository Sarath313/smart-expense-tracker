
# Smart Expense Tracker API

A secure and scalable Personal Finance Management REST API built using Python, FastAPI, SQLAlchemy, and PostgreSQL.

The application allows users to manage their income and expenses, monitor their financial balance, and analyze spending through dashboard APIs.

## Features

### Authentication and Security
- User registration and login
- Password hashing using bcrypt
- JWT-based authentication
- Protected API endpoints
- User-specific data access

### Expense Management
- Create, retrieve, update, and delete expenses
- Expense categorization
- Payment method tracking
- Pagination support
- Input validation

### Income Management
- Create, retrieve, update, and delete income records
- Income source tracking
- Income categorization
- User-specific income records

### Financial Dashboard
- Overall income and expense summary
- Remaining balance calculation
- Monthly financial summary
- Category-wise expense breakdown
- Recent transaction history

### Database and Testing
- PostgreSQL database integration
- SQLAlchemy ORM
- Alembic database migrations
- Automated API tests using Pytest
- FastAPI TestClient and SQLite test database

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| PostgreSQL | Relational database |
| SQLAlchemy | ORM |
| Alembic | Database migrations |
| Pydantic | Data validation |
| JWT | Authentication |
| Passlib / bcrypt | Password hashing |
| Pytest | Automated testing |
| HTTPX | API testing |
| Uvicorn | ASGI server |

## Project Structure

```text
smart-expense-tracker/
│
├── alembic/
│   └── versions/
│
├── app/
│   ├── api/
│   │   ├── auth.py
│   │   ├── dependencies.py
│   │   ├── expenses.py
│   │   ├── income.py
│   │   └── dashboard.py
│   │
│   ├── models/
│   │   ├── user.py
│   │   ├── category.py
│   │   ├── expense.py
│   │   └── income.py
│   │
│   ├── schemas/
│   ├── services/
│   ├── config.py
│   ├── database.py
│   └── main.py
│
├── tests/
│   ├── test_auth.py
│   ├── test_expenses.py
│   ├── test_income.py
│   └── test_dashboard.py
│
├── .env.example
├── .gitignore
├── alembic.ini
├── requirements.txt
└── README.md

```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Sarath313/smart-expense-tracker.git
cd smart-expense-tracker
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root.

Configure the following variables:

```env
PROJECT_NAME=Smart Expense Tracker API
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:5432/expense_tracker_db
SECRET_KEY=YOUR_SECRET_KEY
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Never commit your actual `.env` file or database credentials.

### 5. Run database migrations

```bash
alembic upgrade head
```

### 6. Start the application

```bash
uvicorn app.main:app --reload
```

Application URL:

http://127.0.0.1:8000

Interactive Swagger documentation:

http://127.0.0.1:8000/docs

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register | Register a user |
| POST | /auth/login | Authenticate user |
| GET | /auth/me | Get current user |

### Expenses

| Method | Endpoint | Description |
|---|---|---|
| POST | /expenses/ | Create expense |
| GET | /expenses/ | Retrieve expenses |
| GET | /expenses/{expense_id} | Retrieve expense by ID |
| PUT | /expenses/{expense_id} | Update expense |
| DELETE | /expenses/{expense_id} | Delete expense |

### Income

| Method | Endpoint | Description |
|---|---|---|
| POST | /income/ | Create income |
| GET | /income/ | Retrieve income |
| GET | /income/{income_id} | Retrieve income by ID |
| PUT | /income/{income_id} | Update income |
| DELETE | /income/{income_id} | Delete income |

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | /dashboard/summary | Overall financial summary |
| GET | /dashboard/monthly | Monthly financial summary |
| GET | /dashboard/expense-breakdown | Category-wise spending |
| GET | /dashboard/recent-transactions | Recent transactions |

## Running Automated Tests

Run the complete test suite:

```bash
pytest -v
```

Current test coverage includes:

- Authentication and login
- Expense CRUD operations
- Income CRUD operations
- Dashboard calculations

Latest verified result: 4 tests passed.

## Database Migrations

Generate a migration after model changes:

```bash
alembic revision --autogenerate -m "describe your changes"
```

Apply migrations:

```bash
alembic upgrade head
```

## Future Enhancements

- Budget creation and tracking
- Monthly spending limits
- Financial reports and charts
- CSV and PDF report exports
- Docker deployment
- Cloud deployment
- Role-based administration

## Author

Developed as a backend portfolio project to demonstrate Python backend development, REST API design, database management, authentication, and automated testing.
