
import logging
import time

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import event

from app.database import engine

from app.api.auth import router as auth_router
from app.api.expenses import router as expense_router
from app.api.income import router as income_router
from app.api.dashboard import router as dashboard_router
from app.api.categories import router as category_router


# ==========================================
# LOGGING CONFIGURATION
# ==========================================

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger(__name__)


# ==========================================
# DATABASE QUERY MONITORING
# ==========================================

SLOW_QUERY_THRESHOLD_MS = 500


@event.listens_for(engine, "before_cursor_execute")
def before_cursor_execute(
    conn,
    cursor,
    statement,
    parameters,
    context,
    executemany
):
    context._query_start_time = time.perf_counter()


@event.listens_for(engine, "after_cursor_execute")
def after_cursor_execute(
    conn,
    cursor,
    statement,
    parameters,
    context,
    executemany
):
    start_time = getattr(
        context,
        "_query_start_time",
        None
    )

    if start_time is None:
        return

    duration = (
        time.perf_counter() - start_time
    ) * 1000

    if duration >= SLOW_QUERY_THRESHOLD_MS:
        logger.warning(
            "SLOW DATABASE QUERY - Duration: %.2fms - SQL: %s",
            duration,
            statement
        )
    else:
        logger.debug(
            "DATABASE QUERY - Duration: %.2fms",
            duration
        )


@event.listens_for(engine, "handle_error")
def database_query_error(exception_context):
    logger.error(
        "DATABASE QUERY ERROR - %s",
        exception_context.original_exception
    )


# ==========================================
# APPLICATION LIFECYCLE
# ==========================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    logger.info("Smart Expense Tracker API is starting...")

    yield

    logger.info("Smart Expense Tracker API is shutting down...")


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Smart Expense Tracker API",
    description="Personal Finance Management REST API",
    version="1.0.0",
    lifespan=lifespan
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# CENTRALIZED HTTP EXCEPTION HANDLER
# ==========================================

@app.exception_handler(HTTPException)
async def http_exception_handler(
    request: Request,
    exc: HTTPException
):

    logger.warning(
        "HTTP Error - %s %s - Status: %s - Detail: %s",
        request.method,
        request.url.path,
        exc.status_code,
        exc.detail
    )

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "status_code": exc.status_code,
            "message": exc.detail
        },
        headers=exc.headers
    )


# ==========================================
# GLOBAL EXCEPTION HANDLER
# ==========================================

@app.exception_handler(Exception)
async def global_exception_handler(
    request: Request,
    exc: Exception
):

    logger.exception(
        "Unexpected Error - %s %s",
        request.method,
        request.url.path
    )

    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "status_code": 500,
            "message": "Internal server error"
        }
    )


# ==========================================
# REQUEST LOGGING MIDDLEWARE
# ==========================================

@app.middleware("http")
async def log_requests(request: Request, call_next):

    start_time = time.perf_counter()

    method = request.method
    path = request.url.path

    try:

        response = await call_next(request)

        duration = (
            time.perf_counter() - start_time
        ) * 1000

        logger.info(
            "%s %s - Status: %s - Duration: %.2fms",
            method,
            path,
            response.status_code,
            duration
        )

        return response

    except Exception:

        duration = (
            time.perf_counter() - start_time
        ) * 1000

        logger.exception(
            "%s %s - Request failed - Duration: %.2fms",
            method,
            path,
            duration
        )

        raise


# ==========================================
# REGISTER API ROUTERS
# ==========================================

app.include_router(auth_router)
app.include_router(expense_router)
app.include_router(income_router)
app.include_router(dashboard_router)
app.include_router(category_router)


# ==========================================
# ROOT ENDPOINT
# ==========================================

@app.get("/")
def home():

    logger.info("Root endpoint accessed")

    return {
        "message": "Welcome to Smart Expense Tracker API",
        "status": "Running successfully"
    }

 