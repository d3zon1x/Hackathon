"""Connection manager for backend WebSocket clients."""
from __future__ import annotations

import asyncio
import logging
from typing import Any, Iterable, Set

from fastapi import WebSocket

LOGGER = logging.getLogger(__name__)


class WebSocketManager:
    """Tracks active WebSocket connections and provides broadcast helpers."""

    def __init__(self) -> None:
        self._connections: Set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket) -> None:
        """Accept a new WebSocket connection and add it to the pool."""
        await websocket.accept()
        async with self._lock:
            self._connections.add(websocket)
        LOGGER.debug("WebSocket connected: %s", websocket.client)

    async def disconnect(self, websocket: WebSocket) -> None:
        """Remove a WebSocket connection from the pool."""
        async with self._lock:
            self._connections.discard(websocket)
        LOGGER.debug("WebSocket disconnected: %s", websocket.client)

    async def broadcast(self, message: Any) -> None:
        """Send a JSON-serialisable payload to every active WebSocket."""
        if not self._connections:
            return

        dead_connections: list[WebSocket] = []
        payload = message

        for connection in list(self._connections):
            try:
                await connection.send_json(payload)
            except Exception:  # pragma: no cover - defensive cleanup
                LOGGER.exception("Failed to send WebSocket payload", exc_info=True)
                dead_connections.append(connection)

        if dead_connections:
            async with self._lock:
                for connection in dead_connections:
                    self._connections.discard(connection)

    async def broadcast_many(self, messages: Iterable[Any]) -> None:
        """Broadcast a sequence of payloads."""
        for message in messages:
            await self.broadcast(message)


manager = WebSocketManager()
