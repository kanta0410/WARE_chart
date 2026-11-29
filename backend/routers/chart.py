from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from pydantic import BaseModel
import calendar

from database import get_db
from models import ConditionRecord

router = APIRouter(prefix="/api/chart", tags=["chart"])


class ChartPoint(BaseModel):
    label: str
    score: Optional[float]
    reason: Optional[str]
    is_down: bool


class ChartData(BaseModel):
    points: List[ChartPoint]
    period: str


class BadDay(BaseModel):
    date: str
    score: float
    reason: str


def _get_period_range(period: str, offset: int, now: datetime):
    """offsetを考慮した期間の開始・終了・ラベルを返す"""
    if period == "week":
        days_since_monday = now.weekday()
        this_monday = (now - timedelta(days=days_since_monday)).replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        start = this_monday - timedelta(weeks=offset + 1)
        end = this_monday - timedelta(weeks=offset)
        labels = [str(i + 1) for i in range(7)]
        return start, end, labels

    elif period == "month":
        # offset月前の月
        target = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        for _ in range(offset):
            target = (target - timedelta(days=1)).replace(day=1)
        days_in = calendar.monthrange(target.year, target.month)[1]
        start = target
        end = (target.replace(day=days_in) + timedelta(days=1)).replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        labels = [str(i + 1) for i in range(days_in)]
        return start, end, labels

    else:  # year
        target_year = now.year - offset
        start = datetime(target_year, 1, 1, tzinfo=timezone.utc)
        end = datetime(target_year, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
        labels = [f"{i + 1}月" for i in range(12)]
        return start, end, labels


@router.get("/", response_model=ChartData)
def get_chart(
    period: str = Query("week", pattern="^(week|month|year)$"),
    offset: int = Query(1, ge=0, le=24),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    start, end, labels = _get_period_range(period, offset, now)

    if period == "year":
        year = now.year - offset
        points = _aggregate_by_month(db, start, end, labels, year)
    else:
        points = _aggregate_by_day(db, start, end, labels)

    return ChartData(points=points, period=period)


def _aggregate_by_day(db, start, end, labels):
    records = (
        db.query(ConditionRecord)
        .filter(ConditionRecord.recorded_at >= start, ConditionRecord.recorded_at < end)
        .order_by(ConditionRecord.recorded_at)
        .all()
    )

    day_map: dict = {}
    for r in records:
        day = (r.recorded_at.replace(tzinfo=timezone.utc) - start.replace(tzinfo=timezone.utc)).days
        day_map[day] = r

    points = []
    for i, label in enumerate(labels):
        r = day_map.get(i)
        if r:
            points.append(ChartPoint(
                label=label, score=r.score, reason=r.reason, is_down=(r.action == "down"),
            ))
        else:
            points.append(ChartPoint(label=label, score=None, reason=None, is_down=False))
    return points


def _aggregate_by_month(db, start, end, labels, year):
    records = (
        db.query(ConditionRecord)
        .filter(ConditionRecord.recorded_at >= start, ConditionRecord.recorded_at <= end)
        .order_by(ConditionRecord.recorded_at)
        .all()
    )

    month_map: dict = {}
    for r in records:
        m = r.recorded_at.month - 1
        month_map[m] = r

    points = []
    for i, label in enumerate(labels):
        r = month_map.get(i)
        if r:
            points.append(ChartPoint(
                label=label, score=r.score, reason=r.reason, is_down=(r.action == "down"),
            ))
        else:
            points.append(ChartPoint(label=label, score=None, reason=None, is_down=False))
    return points


@router.get("/bad-days", response_model=List[BadDay])
def get_bad_days(
    period: str = Query("week", pattern="^(week|month|year)$"),
    offset: int = Query(1, ge=0, le=24),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    start, end, _ = _get_period_range(period, offset, now)

    records = (
        db.query(ConditionRecord)
        .filter(
            ConditionRecord.recorded_at >= start,
            ConditionRecord.recorded_at < end,
            ConditionRecord.action == "down",
            ConditionRecord.reason != None,
        )
        .order_by(ConditionRecord.score)
        .limit(5)
        .all()
    )

    return [
        BadDay(
            date=r.recorded_at.strftime("%m/%d"),
            score=r.score,
            reason=r.reason or "",
        )
        for r in records
    ]
