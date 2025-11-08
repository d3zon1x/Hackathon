"""REST endpoints exposing the recommendation engine."""
from __future__ import annotations

from typing import Generator, List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ml.models import Recommendation, RecommendationPriority, RecommendationStatus, RecommendationType
from app.services.recommendation_service import run_recommendation_engine
from db.database import SessionLocal
from models.recommendation import RecommendationRecord

router = APIRouter(prefix="/api/v1/recommendations", tags=["recommendations"])


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:  # pragma: no cover - defensive cleanup
        db.close()


class RecommendationAction(BaseModel):
    action: RecommendationStatus
    quantity_ordered: Optional[int] = None
    supplier: Optional[str] = None
    expected_delivery: Optional[str] = None
    notes: Optional[str] = None


@router.get("/", response_model=List[Recommendation])
async def get_recommendations(
    type: Optional[RecommendationType] = Query(default=None),
    priority: Optional[RecommendationPriority] = Query(default=None),
    status: RecommendationStatus = Query(default=RecommendationStatus.PENDING, alias="status"),
    db: Session = Depends(get_db),
) -> List[Recommendation]:
    stmt = select(RecommendationRecord).where(RecommendationRecord.status == status)
    if type:
        stmt = stmt.where(RecommendationRecord.type == type)
    if priority:
        stmt = stmt.where(RecommendationRecord.priority == priority)
    stmt = stmt.order_by(RecommendationRecord.priority.desc(), RecommendationRecord.confidence.desc())

    results = db.execute(stmt).scalars().all()
    return [record.to_domain() for record in results]


@router.post("/generate", status_code=status.HTTP_202_ACCEPTED)
async def generate_recommendations_now(background_tasks: BackgroundTasks) -> dict[str, str]:
    background_tasks.add_task(run_recommendation_engine)
    return {"message": "Recommendation analysis started"}


@router.post("/{recommendation_id}/action")
async def action_recommendation(
    recommendation_id: int,
    payload: RecommendationAction,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    record = db.get(RecommendationRecord, recommendation_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found")

    record.status = payload.action
    if payload.quantity_ordered is not None:
        record.reasoning += f"\nQuantity ordered: {payload.quantity_ordered}"
    if payload.supplier:
        record.reasoning += f"\nSupplier: {payload.supplier}"
    if payload.expected_delivery:
        record.reasoning += f"\nExpected delivery: {payload.expected_delivery}"
    if payload.notes:
        record.reasoning += f"\nNotes: {payload.notes}"

    db.add(record)
    db.commit()
    return {"message": "Recommendation updated"}
