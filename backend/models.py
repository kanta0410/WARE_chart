from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Date
from sqlalchemy.sql import func
from database import Base


class ConditionRecord(Base):
    """体調記録テーブル"""
    __tablename__ = "condition_records"

    id = Column(Integer, primary_key=True, index=True)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    action = Column(String(10), nullable=False)  # "up" | "stay" | "down"
    score = Column(Float, nullable=False)         # 記録後のスコア（0〜100）
    reason = Column(Text, nullable=True)          # 調子が下がった理由（downの時のみ）


class NikkeiRecord(Base):
    """日経平均株価 日足終値テーブル"""
    __tablename__ = "nikkei_records"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False, unique=True, index=True)  # 日付（重複なし）
    close_price = Column(Float, nullable=False)                    # 終値
    fetched_at = Column(DateTime(timezone=True), server_default=func.now())
