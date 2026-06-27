from fastapi import APIRouter, HTTPException
from database import supabase
from models import ComplaintCreate

router = APIRouter(
    prefix="/complaints", # このファイルに書くAPIのURLの先頭にはすべて "/complaints" が自動で付きます
    tags=["complaints"]
)

# 愚痴の登録 (POST /complaints)
@router.post("")
def create_complaint(complaint: ComplaintCreate):
    try:
        response = supabase.table("complaints").insert({
            "content": complaint.content,
            "condition_id": str(complaint.condition_id) # UUIDオブジェクトを文字列に変換して保存します
        }).execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")
