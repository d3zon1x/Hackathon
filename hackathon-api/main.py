from contextlib import asynccontextmanager

from collections.abc import Generator

from fastapi import Depends, FastAPI

from app.api.routes.shopify import router as shopify_router
from app.api.routes.recommendations import router as recommendations_router
from app.tasks.scheduled import start_scheduler
from sqlalchemy import text
from sqlalchemy.orm import Session

from db.database import SessionLocal, init_db
from models import Invoice, PurchaseOrder, ReconciliationResult


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    start_scheduler()
    yield


app = FastAPI(lifespan=lifespan)

app.include_router(shopify_router)
app.include_router(recommendations_router)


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
    db.execute(text("SELECT 1"))
    _ = (Invoice, PurchaseOrder, ReconciliationResult)
    return {"status": "ok"}

#todo
# Add more endpoints for CRUD operations on PurchaseOrder, Invoice, and ReconciliationResult
# Add alembic for database migrations
