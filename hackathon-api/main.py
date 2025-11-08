from contextlib import asynccontextmanager

from collections.abc import Generator

from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import Base, SessionLocal, engine
from models import Invoice, PurchaseOrder, ReconciliationResult


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(lifespan=lifespan)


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
