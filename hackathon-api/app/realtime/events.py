"""Utilities to publish realtime events to connected clients."""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from app.realtime.manager import manager


async def publish_event(topic: str, data: Any, *, source: str = "internal", metadata: Optional[Dict[str, Any]] = None) -> None:
    """Broadcast a structured event payload to all websocket clients."""
    payload = {
        "topic": topic,
        "event": topic,
        "source": source,
        "data": data,
        "metadata": metadata or {},
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await manager.broadcast(payload)


def publish_event_background(topic: str, data: Any, *, source: str = "internal", metadata: Optional[Dict[str, Any]] = None) -> None:
    """Schedule a background task which broadcasts the payload without awaiting it."""
    asyncio.create_task(publish_event(topic, data, source=source, metadata=metadata))
