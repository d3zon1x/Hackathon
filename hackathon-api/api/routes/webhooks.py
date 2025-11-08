"""Webhook endpoints for external systems (e.g. Shopify)."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from fastapi import APIRouter, Header, HTTPException, Request, status

from app.realtime.events import publish_event_background

LOGGER = logging.getLogger(__name__)

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


@router.post("/shopify", status_code=status.HTTP_202_ACCEPTED)
async def receive_shopify_webhook(
    request: Request,
    x_shopify_topic: Optional[str] = Header(default=None, convert_underscores=False),
    x_shopify_shop_domain: Optional[str] = Header(default=None, convert_underscores=False),
) -> Dict[str, Any]:
    """Consume Shopify webhook payloads and forward them to websocket clients."""
    try:
        payload = await request.json()
    except Exception as exc:  # pragma: no cover - defensive
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid JSON payload") from exc

    topic = (x_shopify_topic or payload.get("topic") or "shopify/unknown").lower()
    metadata = {
        "shop_domain": x_shopify_shop_domain,
        "headers": {
            header.decode().lower(): value.decode() if isinstance(value, bytes) else value
            for header, value in request.headers.raw
        },
    }

    LOGGER.info("Received Shopify webhook: topic=%s domain=%s", topic, x_shopify_shop_domain)

    publish_event_background(
        topic,
        payload,
        source="shopify",
        metadata=metadata,
    )

    return {"status": "accepted"}
