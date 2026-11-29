"""
ダミーデータ投入 API
POST /api/seed  → 3ヶ月分のダミーデータ（体調 + 日経）を挿入
DELETE /api/seed → 全データを削除してリセット
"""
import random
import math
from datetime import datetime, timezone, timedelta, date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from auth import require_api_token
from database import get_db
from models import ConditionRecord, NikkeiRecord

router = APIRouter(prefix="/api/seed", tags=["seed"])

REASONS_DOWN = [
    "睡眠不足で頭が痛かった",
    "仕事でミスをしてしまった",
    "人間関係でストレスを感じた",
    "体が重くて集中できなかった",
    "悪夢を見て夜中に起きてしまった",
    "食欲がなくて食事を抜いてしまった",
    "天気が悪くて気分が落ちた",
    "締め切りに追われてプレッシャーがあった",
    "久しぶりに思い出したくないことを思い出した",
    "運動不足が続いている",
]


def _generate_score_series(days: int, start: float = 50.0) -> list:
    """
    50に回帰するランダムウォークでスコア列を生成
    """
    scores = [start]
    for _ in range(days - 1):
        curr = scores[-1]
        # 50に向かう引力 + ランダムノイズ
        gravity = (50.0 - curr) * 0.08
        noise = random.gauss(0, 4)
        delta = gravity + noise
        new = max(0.0, min(100.0, curr + delta))
        scores.append(round(new, 1))
    return scores


def _generate_nikkei_series(days: int, start: float = 38500.0) -> list:
    """
    日経平均の疑似データ（実際のレンジ38000〜41000くらい）
    """
    prices = [start]
    for _ in range(days - 1):
        curr = prices[-1]
        # 平均回帰 + トレンド + ノイズ
        gravity = (39500 - curr) * 0.02
        trend = random.gauss(30, 200)
        new = max(35000.0, min(45000.0, curr + gravity + trend))
        prices.append(round(new, 2))
    return prices


@router.post("/")
def insert_seed_data(
    db: Session = Depends(get_db),
    _: None = Depends(require_api_token),
):
    """3ヶ月分のダミーデータを挿入（既存データがある場合はスキップ）"""
    # すでにデータがあればスキップ
    existing = db.query(ConditionRecord).count()
    if existing > 0:
        return {
            "status": "skipped",
            "message": f"既に {existing} 件のデータがあります。/api/seed DELETE でリセットしてください。",
            "count": existing
        }

    days = 365  # 1年分
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=days - 1)

    scores = _generate_score_series(days)
    nikkei_prices = _generate_nikkei_series(days, start=38800.0)

    condition_count = 0
    nikkei_count = 0

    for i in range(days):
        d = start_date + timedelta(days=i)
        score = scores[i]

        # スコアの変化からアクションを推定
        if i == 0:
            action = "stay"
        else:
            diff = score - scores[i - 1]
            if diff > 2:
                action = "up"
            elif diff < -2:
                action = "down"
            else:
                action = "stay"

        reason = None
        if action == "down" and score < 45:
            reason = random.choice(REASONS_DOWN)

        # 体調記録（1日1回、17〜23時のランダムな時刻）
        hour = random.randint(17, 22)
        minute = random.randint(0, 59)
        recorded_at = datetime(d.year, d.month, d.day, hour, minute, 0, tzinfo=timezone.utc)

        cond = ConditionRecord(
            recorded_at=recorded_at,
            action=action,
            score=score,
            reason=reason,
        )
        db.add(cond)
        condition_count += 1

        # 日経（平日のみ）
        weekday = d.weekday()  # 0=月, 6=日
        if weekday < 5:  # 平日
            existing_n = db.query(NikkeiRecord).filter(NikkeiRecord.date == d).first()
            if not existing_n:
                nk = NikkeiRecord(
                    date=d,
                    close_price=nikkei_prices[i],
                    fetched_at=datetime.now(timezone.utc),
                )
                db.add(nk)
                nikkei_count += 1

    db.commit()

    return {
        "status": "ok",
        "condition_records": condition_count,
        "nikkei_records": nikkei_count,
        "period": f"{start_date} 〜 {today}",
    }


@router.delete("/")
def delete_all_data(
    db: Session = Depends(get_db),
    _: None = Depends(require_api_token),
):
    """全データを削除してリセット"""
    cond_count = db.query(ConditionRecord).delete()
    nikkei_count = db.query(NikkeiRecord).delete()
    db.commit()
    return {
        "status": "reset",
        "deleted_condition": cond_count,
        "deleted_nikkei": nikkei_count,
    }
