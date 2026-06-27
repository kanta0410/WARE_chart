import os
from uuid import UUID
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from supabase import create_client, Client

app = FastAPI(title="condition-tracker API")

# CORS設定 (Next.jsからのアクセスを許可)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Docker Composeから渡された環境変数を読み込んでSupabaseクライアントを初期化
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_ANON_KEY = os.environ.get("SUPABASE_ANON_KEY")

if not SUPABASE_URL or not SUPABASE_ANON_KEY:
    raise RuntimeError("Supabase of connection environment variables are not set. Check .env file.")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)

# 数据検証用のPydanticモデル定義 (調子)
class ConditionCreate(BaseModel):
    score: int = Field(..., ge=1, le=100, description="調子の点数 (1〜100)")
    notes: str | None = None

# データ検証用のPydanticモデル定義 (愚痴)
class ComplaintCreate(BaseModel):
    content: str = Field(..., min_length=1, description="愚痴の本文")
    condition_id: UUID = Field(..., description="紐付ける調子データのID (UUID)")

# ヘルスチェック
@app.get("/health")
def health_check():
    return {"status": "ok"}

# 調子の登録 (POST /conditions)
@app.post("/conditions")
def create_condition(condition: ConditionCreate):
    try:
        response = supabase.table("conditions").insert({
            "score": condition.score,
            "notes": condition.notes
        }).execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")

# 調子一覧の取得 (GET /conditions)
@app.get("/conditions")
def get_conditions():
    try:
        response = supabase.table("conditions").select("*").order("created_at", desc=True).execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")

# 愚痴の登録 (POST /complaints)
@app.post("/complaints")
def create_complaint(complaint: ComplaintCreate):
    try:
        response = supabase.table("complaints").insert({
            "content": complaint.content,
            "condition_id": str(complaint.condition_id) # UUIDを文字列形式に変換して保存します
        }).execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")

