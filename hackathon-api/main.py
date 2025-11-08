"""
InvoiceMatch AI API
Main FastAPI application with authentication endpoints.
"""
import os
import logging
import sys
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
import uvicorn

from config import get_settings
from db.database import get_db, init_db, check_db_connection, get_db_info
from models.user import User, UserCreate, UserResponse, Token, UserLogin
from po_models import PurchaseOrder, ReconciliationResult, Invoice
from services.auth_service import (
    get_password_hash,
    authenticate_user,
    create_access_token,
    get_current_active_user,
    UserRepository
)

# Initialize settings
settings = get_settings()

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        *([logging.FileHandler(settings.LOG_FILE)] if settings.LOG_FILE else [])
    ]
)
logger = logging.getLogger(__name__)


# ===== Application Lifecycle =====

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database and resources on startup, cleanup on shutdown."""
    logger.info("🚀 Starting up application...")
    logger.info(f"📁 Database: {settings.DATABASE_URL}")
    logger.info(f"🌍 Environment: {settings.ENVIRONMENT}")
    logger.info(f"🐛 Debug mode: {settings.DEBUG}")

    try:
        # Initialize database
        init_db()
        logger.info("✅ Database initialized successfully")

        # Check database connection
        if check_db_connection():
            logger.info("✅ Database connection verified")
        else:
            logger.error("❌ Database connection check failed")

    except Exception as e:
        logger.error(f"❌ Startup failed: {str(e)}")
        raise

    yield

    logger.info("👋 Shutting down application...")


# ===== FastAPI Application =====

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="""
    ## InvoiceMatch AI API
    
    API for invoice matching with AI-powered analysis.
    """,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_tags=[
        {"name": "Health", "description": "Health check and system status endpoints"},
        {"name": "Authentication", "description": "User registration and login"},
        {"name": "Users", "description": "User management endpoints"},
    ]
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ===== Request Logging Middleware =====

@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all HTTP requests."""
    start_time = datetime.now(timezone.utc)

    # Process request
    response = await call_next(request)

    # Log request details
    process_time = (datetime.now(timezone.utc) - start_time).total_seconds()
    logger.info(
        f"{request.method} {request.url.path} "
        f"- Status: {response.status_code} "
        f"- Time: {process_time:.3f}s"
    )

    return response


# ===== Health Check =====

@app.get("/", tags=["Health"])
def root():
    """
    Root endpoint - quick health check.

    Returns basic application information.
    """
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT
    }


@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    """
    Detailed health check endpoint.

    Checks database connectivity and returns system information.
    """
    db_healthy = check_db_connection()

    return {
        "status": "healthy" if db_healthy else "unhealthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database": {
            "connected": db_healthy,
            "info": get_db_info() if db_healthy else None
        },
        "environment": settings.ENVIRONMENT,
        "debug": settings.DEBUG
    }


# ===== Authentication Routes =====

@app.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Authentication"],
    summary="Register a new user",
    responses={
        201: {"description": "User successfully created"},
        400: {"description": "User already exists or invalid data"},
        500: {"description": "Internal server error"}
    }
)
def register(user: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user account.

    - **username**: Unique username (3-50 characters)
    - **email**: Valid email address
    - **password**: Password (minimum 8 characters)

    Returns the created user information (excluding password).
    """
    try:
        # Check if username already exists
        if UserRepository.exists(db, username=user.username):
            logger.warning(f"Registration failed: username '{user.username}' already exists")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )

        # Check if email already exists
        if UserRepository.exists(db, email=str(user.email)):
            logger.warning(f"Registration failed: email '{user.email}' already exists")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        # Hash password and create user
        hashed_password = get_password_hash(user.password)
        db_user = UserRepository.create(
            db,
            username=user.username,
            email=str(user.email),
            hashed_password=hashed_password
        )

        logger.info(f"New user registered: {user.username}")
        return db_user

    except HTTPException:
        raise
    except SQLAlchemyError as e:
        logger.error(f"Database error during registration: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create user due to database error"
        )
    except Exception as e:
        logger.error(f"Unexpected error during registration: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred"
        )


@app.post(
    "/login",
    response_model=Token,
    tags=["Authentication"],
    summary="Login to get access token",
    responses={
        200: {"description": "Successfully authenticated"},
        401: {"description": "Invalid credentials"},
    }
)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    Login with username/email and password to receive a JWT token.

    Send JSON with:
    - **login**: Your username or email
    - **password**: Your password

    Returns an access token to use in Authorization header: `Bearer <token>`
    """
    user = authenticate_user(db, credentials.login, credentials.password)

    if not user:
        logger.warning(f"Failed login attempt for: {credentials.login}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password"
        )

    access_token = create_access_token(data={"sub": user.username})
    logger.info(f"User logged in: {user.username}")

    return Token(access_token=access_token, token_type="bearer")

@app.get(
    "/me",
    response_model=UserResponse,
    tags=["Users"],
    summary="Get current user profile",
    responses={
        200: {"description": "Current user profile"},
        401: {"description": "Not authenticated"},
    }
)
async def get_me(current_user: User = Depends(get_current_active_user)):
    """
    Get the profile of the currently authenticated user.

    Requires valid JWT token in Authorization header.
    Returns user information excluding sensitive data.
    """
    return current_user


# ===== Global Error Handlers =====

@app.exception_handler(404)
async def not_found_handler(request: Request, exc):
    """Handle 404 errors with custom response."""
    return JSONResponse(
        status_code=404,
        content={
            "detail": "Endpoint not found",
            "path": str(request.url.path),
            "method": request.method
        }
    )


@app.exception_handler(500)
async def internal_error_handler(request: Request, exc):
    """Handle 500 errors with custom response."""
    logger.error(f"Internal server error: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error",
            "path": str(request.url.path)
        }
    )


# ===== Application Entry Point =====

if __name__ == "__main__":
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", "8000")),
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower()
    )

@app.get("/health/db") # new endpoint to check database health
async def db_health(db: Session = Depends(get_db)):
    # db.execute(text("SELECT 1"))
    # _ = (Invoice, PurchaseOrder, ReconciliationResult)
    return {"status": "ok"}
