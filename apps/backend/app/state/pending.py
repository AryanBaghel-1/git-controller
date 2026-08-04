from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4


@dataclass
class PendingAction:
    id: str
    type: str
    payload: dict[str, Any]
    created_at: str


class PendingActionStore:
    def __init__(self):
        self._actions: dict[str, PendingAction] = {}

    def add(self, action_type: str, payload: dict[str, Any]) -> PendingAction:
        action = PendingAction(
            id=str(uuid4()),
            type=action_type,
            payload=payload,
            created_at=datetime.now(tz=timezone.utc).isoformat(),
        )
        self._actions[action.id] = action

        return action

    def list(self) -> list[PendingAction]:
        return list(self._actions.values())

    def get(self, action_id: str) -> PendingAction | None:
        return self._actions.get(action_id)

    def remove(self, action_id: str) -> PendingAction | None:
        return self._actions.pop(action_id, None)

    def clear(self) -> None:
        self._actions.clear()


pending_actions = PendingActionStore()
