
from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.expenses import router as expense_router
from app.api.income import router as income_router
from app.api.dashboard import router as dashboard_router

app = FastAPI(
    title="Smart Expense Tracker API",
    description="Personal Finance Management REST API",
    version="1.0.0"
)

app.include_router(auth_router)
app.include_router(expense_router)
app.include_router(income_router)
app.include_router(dashboard_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to Smart Expense Tracker API",
        "status": "Running successfully"
    }

