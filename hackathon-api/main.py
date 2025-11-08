from contextlib import asynccontextmanager

from collections.abc import Generator

from fastapi import Depends, FastAPI
from starlette.middleware.cors import CORSMiddleware

from api.routes.shopify import router as shopify_router
from api.routes.auth import router as auth_router
from sqlalchemy import text
from sqlalchemy.orm import Session

from config import Settings
from database import Base, SessionLocal, engine


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(lifespan=lifespan)

origins = Settings.CORS_ORIGINS

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(shopify_router)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
async def root():
    return {"message": "Hello World"}

@app.get("/health/db") # new endpoint to check database health
async def db_health(db: Session = Depends(get_db)):
    # db.execute(text("SELECT 1"))
    # _ = (Invoice, PurchaseOrder, ReconciliationResult)
    return {"status": "ok"}

#todo
# Add more endpoints for CRUD operations on PurchaseOrder, Invoice, and ReconciliationResult
# Add alembic for database migrations
