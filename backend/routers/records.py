from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime, timezone

from auth import require_api_token
from database import get_db
from models import ConditionRecord

router = APIRouter(prefix="/api/records", tags=["records"])

# =========================================================
# スコアアルゴリズム（50に回帰する設計）
#
# 上半分（50以上）: 上がりにくく・下がりやすい
#   100-90: +3 / -20
#    90-80: +5 / -15
#    80-70: +7 / -7
#    70-60: +15 / -5
#    60-50: +20 / -3
#
# 下半分（50未満）: 上がりやすく・下がりにくい（対称）
#    50-40: +20 / -3
#    40-30: +15 / -5
#    30-20: +7  / -7
#    20-10: +5  / -15
#    10- 0: +3  / -20
# =========================================================
def calc_new_score(current: float, action: str) -> float:
    if action == "stay":
        return current

    if action == "up":
        if current >= 90:
            delta = 3
        elif current >= 80:
            delta = 5
        elif current >= 70:
            delta = 7
        elif current >= 60:
            delta = 15
        elif current >= 50:
            delta = 20
        # 50未満（下半分）: 上がりやすい
        elif current >= 40:
            delta = 20
        elif current >= 30:
            delta = 15
        elif current >= 20:
            delta = 7
        elif current >= 10:
            delta = 5
        else:
            delta = 3
        return min(100.0, current + delta)

    if action == "down":
        if current >= 90:
            delta = 20
        elif current >= 80:
            delta = 15
        elif current >= 70:
            delta = 7
        elif current >= 60:
            delta = 5
        elif current >= 50:
            delta = 3
        # 50未満（下半分）: 下がりにくい
        elif current >= 40:
            delta = 3
        elif current >= 30:
            delta = 5
        elif current >= 20:
            delta = 7
        elif current >= 10:
            delta = 15
        else:
            delta = 20
        return max(0.0, current - delta)

    return current


# =========================================================
# スキーマ
# =========================================================
class RecordCreate(BaseModel):
    action: str       # "up" | "stay" | "down"
    reason: Optional[str] = None


class RecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    recorded_at: datetime
    action: str
    score: float
    reason: Optional[str]


# =========================================================
# エンドポイント
# =========================================================
@router.post("/", response_model=RecordResponse)
def create_record(
    body: RecordCreate,
    db: Session = Depends(get_db),
    _: None = Depends(require_api_token),
):
    if body.action not in ("up", "stay", "down"):
        raise HTTPException(status_code=400, detail="action must be 'up', 'stay', or 'down'")

    # 直近のスコアを取得（なければ50から開始）
    latest = (
        db.query(ConditionRecord)
        .order_by(ConditionRecord.recorded_at.desc())
        .first()
    )
    current_score = latest.score if latest else 50.0
    new_score = calc_new_score(current_score, body.action)

    record = ConditionRecord(
        action=body.action,
        score=new_score,
        reason=body.reason if body.action == "down" else None,
        recorded_at=datetime.now(timezone.utc),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
