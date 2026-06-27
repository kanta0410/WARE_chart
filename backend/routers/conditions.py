from fastapi import APIRouter, HTTPException
# さきほど作った database.py から supabase を、models.py からデータモデルを読み込みます
from database import supabase
from models import ConditionCreate

# main.py の代わりに APIRouter という「ミニ版のapp」を使います
router = APIRouter(
    prefix="/conditions", # このファイルに書くAPIのURLの先頭にはすべて "/conditions" が自動で付きます
    tags=["conditions"]   # ドキュメント（仕様書）で整理するためのタグ名です
)

# 調子の登録 (POST /conditions)
# ※上の prefix で "/conditions" が付くため、ここでは空の "" を指定します
@router.post("")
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
@router.get("")
def get_conditions():
    try:
        response = supabase.table("conditions").select("*").order("created_at", desc=True).execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")
