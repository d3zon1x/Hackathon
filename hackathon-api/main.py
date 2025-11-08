from contextlib import asynccontextmanager

from collections.abc import Generator

from fastapi import Depends, FastAPI, WebSocket, WebSocketDisconnect
from starlette.middleware.cors import CORSMiddleware

from api.routes.shopify import router as shopify_router
from app.api.routes.recommendations import router as recommendations_router
from api.routes.auth import router as auth_router
from api.routes.webhooks import router as webhooks_router
from app.tasks.scheduled import start_scheduler
from sqlalchemy import text
from sqlalchemy.orm import Session

from config import Settings
from db.database import SessionLocal, init_db
from models import Invoice, PurchaseOrder, ReconciliationResult
from app.realtime.manager import manager


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    start_scheduler()
    yield


app = FastAPI(lifespan=lifespan)

origins = Settings.CORS_ORIGINS  # already a list from config.py

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(shopify_router)
app.include_router(recommendations_router)
app.include_router(auth_router)
app.include_router(webhooks_router)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
async def root():
    return {"message": "Hello World"}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await manager.disconnect(websocket)
    except Exception:  # pragma: no cover - defensive cleanup
        await manager.disconnect(websocket)


@app.get("/health/db") # new endpoint to check database health
async def db_health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    _ = (Invoice, PurchaseOrder, ReconciliationResult)
    return {"status": "ok"}

#todo
# Add more endpoints for CRUD operations on PurchaseOrder, Invoice, and ReconciliationResult
# Add alembic for database migrations
