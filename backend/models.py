from uuid import UUID
from pydantic import BaseModel, Field

# 1. 「調子のデータ」を登録する時のルール
class ConditionCreate(BaseModel):
    # 点数は「整数（int）」で、「1以上（ge=1）」「100以下（le=100）」でなければならないという必須ルール
    score: int = Field(..., ge=1, le=100, description="調子の点数 (1〜100)")
    # メモは「文字列（str）」または「空っぽ（None）」でも良く、初期値は空っぽにします
    notes: str | None = None

# 2. 「愚痴のデータ」を登録する時のルール
class ComplaintCreate(BaseModel):
    # 愚痴の本文は最低1文字以上（min_length=1）必要というルール
    content: str = Field(..., min_length=1, description="愚痴の本文")
    # どの調子データに紐づくかを示すIDは、必ずUUIDの形式（文字列の規格）でなければならないというルール
    condition_id: UUID = Field(..., description="紐付ける調子データのID (UUID)")
