# Smart Expense Tracker API

A backend-focused Personal Finance Management REST API built using **Python, FastAPI, PostgreSQL, and SQLAlchemy**.

Smart Expense Tracker enables users to securely manage income and expenses, track financial balances, filter transactions, and analyze financial activity through dashboard APIs.

The project demonstrates practical backend engineering concepts, including REST API development, JWT authentication, relational database design, database migrations, query optimization, connection pooling, exception handling, and automated testing.

---

## Key Features

### 1. Authentication and Security
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API endpoints.
- User-specific data access and ownership validation.
- Centralized HTTP and application exception handling.

### 2. Expense Management
- Create, retrieve, update, and delete expenses.
- Expense categorization.
- Payment method tracking.
- Search expenses by title.
- Filter by category, date range, and amount range.
- Pagination with total record count and `has_more` information.
- Nested category information in API responses.
- Input validation using Pydantic.

### 3. Income Management
- Create, retrieve, update, and delete income records.
- Income source tracking.
- Income categorization.
- Search and filter income records.
- Date and amount range filtering.
- Pagination support.
- User-specific income records.

### 4. Financial Dashboard
- Overall income and expense summary.
- Available balance calculation.
- Monthly financial summary.
- Monthly income and expense trends.
- Category-wise expense breakdown.
- Recent transaction history.
- Total transaction count and average expense calculation.

### 5. Database and Performance
- PostgreSQL relational database integration.
- SQLAlchemy ORM.
- Alembic database migrations.
- Database connection pooling.
- Connection health checks using `pool_pre_ping`.
- Database indexes for frequently queried transaction fields.
- SQL query execution monitoring.
- Slow-query warnings for queries exceeding 500 ms.

### 6. Testing and Reliability
- Automated testing using Pytest.
- FastAPI TestClient.
- Isolated SQLite test database.
- Authentication and authorization testing.
- CRUD operation testing.
- Dashboard calculation testing.
- Request logging and error handling.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend programming |
| FastAPI | REST API development |
| PostgreSQL | Relational database |
| SQLAlchemy | ORM and database queries |
| Alembic | Database migrations |
| Pydantic | Request validation and response schemas |
| JWT | Authentication |
| Passlib / bcrypt | Password hashing |
| Pytest | Automated testing |
| HTTPX | API testing |
| Uvicorn | ASGI application server |

---

## Project Architecture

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
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── expense.py
│   │   ├── income.py
│   │   └── common.py
│   │
│   ├── services/
│   │   └── security.py
│   │
│   ├── config.py
│   ├── database.py
│   └── main.py
│
├── tests/
│   ├── test_auth.py
│   ├── test_authorization.py
│   ├── test_common.py
│   ├── test_dashboard.py
│   ├── test_database.py
│   ├── test_expenses.py
│   ├── test_income.py
│   └── test_middleware.py
│
├── .env.example
├── .gitignore
├── alembic.ini
├── requirements.txt
└── README.md
```

---

## Installation and Setup

### Prerequisites

- Python 3.12 or later.
- PostgreSQL.
- Git.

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

Replace the placeholder values with your local configuration.

**Security:** Never commit your actual `.env` file, database password, or JWT secret to GitHub.

### 5. Run database migrations

```bash
alembic upgrade head
```

### 6. Start the backend

```bash
uvicorn app.main:app --reload
```

Application URL:

http://127.0.0.1:8000

Interactive Swagger documentation:

http://127.0.0.1:8000/docs

---

## API Documentation

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Authenticate a user |
| POST | `/auth/token` | Obtain an OAuth2-compatible access token |
| GET | `/auth/me` | Retrieve the authenticated user's details |

### Expense Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/expenses/` | Create an expense |
| GET | `/expenses/` | Retrieve expenses with filtering and pagination |
| GET | `/expenses/{expense_id}` | Retrieve an expense by ID |
| PUT | `/expenses/{expense_id}` | Update an expense |
| DELETE | `/expenses/{expense_id}` | Delete an expense |

**Available expense filters:**
- `search`
- `category_id`
- `date_from`
- `date_to`
- `min_amount`
- `max_amount`
- `skip`
- `limit`

### Income Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/income/` | Create an income record |
| GET | `/income/` | Retrieve income with filtering and pagination |
| GET | `/income/{income_id}` | Retrieve income by ID |
| PUT | `/income/{income_id}` | Update an income record |
| DELETE | `/income/{income_id}` | Delete an income record |

**Available income filters:**
- `search`
- `category_id`
- `date_from`
- `date_to`
- `min_amount`
- `max_amount`
- `skip`
- `limit`

### Financial Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard/summary` | Overall financial summary |
| GET | `/dashboard/monthly` | Monthly financial summary |
| GET | `/dashboard/monthly-trends` | Monthly income and expense trends |
| GET | `/dashboard/expense-breakdown` | Category-wise expense breakdown |
| GET | `/dashboard/recent-transactions` | Recent transaction history |

---

## API Response Format

The application uses a reusable API response schema to maintain consistent response structures.

Example:

```json
{
  "success": true,
  "message": "Expenses retrieved successfully",
  "data": {
    "items": [],
    "total": 0,
    "skip": 0,
    "limit": 20,
    "has_more": false
  }
}
```

---

## Database Design

The application uses PostgreSQL with SQLAlchemy ORM.

### Main database tables

| Table | Responsibility |
|---|---|
| users | Stores user accounts and authentication information |
| categories | Stores income and expense categories |
| expenses | Stores user expense transactions |
| incomes | Stores user income transactions |

Alembic manages database schema changes and version-controlled migrations.

Database indexes support common transaction lookup and date-based query patterns.

---

## Running Automated Tests

Run the complete test suite:

```bash
pytest -v
```

### Latest verified test results

**36 tests passed.**

Test coverage includes:

- User registration and authentication.
- Duplicate email and invalid login handling.
- JWT authentication and authorization.
- Cross-user data access protection.
- Expense CRUD operations and validation.
- Income CRUD operations and filtering.
- Dashboard financial calculations.
- Monthly financial trends.
- Database session management.
- Request middleware and error logging.

---

## Database Migrations

Generate a migration after modifying database models:

```bash
alembic revision --autogenerate -m "describe your changes"
```

Apply migrations:

```bash
alembic upgrade head
```

Check the current migration:

```bash
alembic current
```

---

## Future Enhancements

- Budget creation and management.
- Monthly spending limits and alerts.
- CSV and PDF financial report exports.
- Docker containerization.
- Cloud deployment.
- API rate limiting.
- Integration and load testing.

---

## Author

**Sarath**

Backend development portfolio project demonstrating practical experience with Python, FastAPI, PostgreSQL, REST API development, authentication, database management, performance monitoring, and automated testing.

GitHub Repository:  
https://github.com/Sarath313/smart-expense-tracker

