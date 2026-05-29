# condition-tracker 実装計画書（最新版）

ハッカソンアプリケーション「condition-tracker」を、Dockerを利用してステップバイステップで構築するための全体ロードマップと具体的な作業指示です。

## 開発の全体方針
- **AIによる自動のコード生成・ファイル作成・コマンド実行は一切行いません。** 全て提示された手順に従って、ユーザー自身が実装および検証を行います。
- ステップごとに動作確認（検証）を行い、正常に動作することを確認してから次のステップへ進みます。

---

## 技術スタック
- **Frontend**: Next.js (React, TypeScript)
- **Backend**: FastAPI (Python)
- **Database**: Supabase (PostgreSQL)
- **Infrastructure**: Docker / Docker Compose

---

## 最終的なディレクトリ設計

```text
condition-tracker/ (ワークスペースルート)
├── docker-compose.yml
├── .env                          # 環境変数（Supabase URL, Anon Keyなど）
│
├── frontend/                     # Next.js プロジェクト
│   ├── Dockerfile
│   ├── package.json
│   ├── next.config.js
│   ├── tsconfig.json
│   └── src/
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx              # トップ（今日の調子入力）
│       │   └── history/
│       │       └── page.tsx          # グラフ表示ページ
│       ├── components/
│       │   ├── ConditionInput.tsx    # 上がった/下がった/変わらない ボタン
│       │   ├── ConditionChart.tsx    # グラフコンポーネント
│       │   └── ComplaintForm.tsx     # 愚痴入力フォーム（閾値以下の時に表示）
│       ├── lib/
│       │   └── api.ts                # FastAPI へのfetchラッパー
│       └── types/
│           └── index.ts              # 型定義
│
└── backend/                      # FastAPI プロジェクト
    ├── Dockerfile
    ├── requirements.txt
    ├── main.py                   # エントリーポイント
    ├── database.py               # Supabase クライアント初期化
    ├── models.py                 # Pydanticモデル（リクエスト/レスポンス型）
    ├── routers/
    │   ├── conditions.py         # GET/POST /conditions のルーティング
    │   └── complaints.py         # POST /complaints のルーティング
    └── schemas/
        └── condition.py          # DBスキーマ定義
```

---

## 実実装ステップ・ロードマップ

### Step 1 — Docker基盤の構築 (完了)
`docker-compose.yml` と frontend/backend の `Dockerfile` を作成し、最小構成でコンテナがビルドできることを確認。

### Step 2 — Supabaseのテーブル設計 (完了)
Supabase上に `conditions` テーブルと `complaints` テーブルを作成（SQL実行）。
`.env` に実際のURLとAnon Keyを設定。

### Step 3 — FastAPI基盤の構築 (完了)
`backend/main.py` を作成し、`/health` エンドポイントで `{"status": "ok"}` が返ることを確認。

### Step 4 — conditionsエンドポイントの実装 (完了)
調子データの登録 (POST `/conditions`) と一覧取得 (GET `/conditions`) を実装し、PowerShellから動作を確認。

### Step 5 — complaintsエンドポイントの実装 (現在地)
愚痴データの登録 (POST `/complaints`) を実装し、先に登録した調子IDに紐付けて保存できることを検証。

### Step 5.5 — 【追加】バックエンドのディレクトリ整理（リファクタリング）
現在 `main.py` にすべて記述されているバックエンドコードを、最終設計に合わせて `database.py`, `models.py`, `routers/` 配下のファイルへと分割。

### Step 6 — Next.js基盤の構築
Next.jsの初期化、コンテナへのマウント、および画面が表示される最小構成を作成。

### Step 7 — 調子入力UIの実装
`ConditionInput.tsx` を作成し、FastAPIへPOSTリクエストを送信できることを確認。

### Step 8 — グラフUIの実装
`ConditionChart.tsx` を作成し、登録されたデータをチャート形式で可視化。

### Step 9 — 愚痴入力UIの実装
調子が「下がった」ときのみ `ComplaintForm.tsx` を表示し、愚痴を登録できるように紐付け。

---

## Step 5: complaints エンドポイントの実装と検証手順

### ① `backend/main.py` の実装
* **役割**: `ComplaintCreate` モデルを追加し、`POST /complaints` エンドポイントを定義。
* **記述内容**: (すでに main.py に記述・保存済みのため、次の検証手順へ進んでください)

### ② 動作検証（ご自身で実行する手順）
1. ターミナルでコンテナが起動していることを確認します（起動していなければ `docker compose up --build`）。
2. 先ほど `POST /conditions` をテストした際に返ってきた調子データの **`id`**（UUID形式。例: `26222d30-fb77-4b4a-b1b4-3d02e085d878`）をコピーします。
3. 別のPowerShellウィンドウを開き、以下のコマンドの `【コピーしたUUID】` を書き換えて実行してください。

```powershell
Invoke-RestMethod -Uri "http://localhost:8000/complaints" -Method Post -Body '{"content": "思ったようにコードが動かなくてつらい", "condition_id": "【コピーしたUUID】"}' -ContentType "application/json; charset=utf-8"
```

* **期待される反応**:
  Supabaseの `complaints` テーブルにデータが保存され、登録された愚痴のデータ（`id`, `content`, `condition_id`,     ※Supabaseにデータが登録され、JSONデータが返ってくれば成功です！

---

## Step 5.5: バックエンドのディレクトリ整理（リファクタリング）の具体的な指示

現在 `main.py` 1つにまとまっているバックエンドの処理を、拡張性と視認性を高めるために、ご提示いただいたディレクトリ設計に合わせてファイル分割します。

ご自身で以下の4つの新規ファイルを作成し、それぞれのコードをコピー＆ペーストしてください。最後に `main.py` を書き換えます。

### ① `backend/database.py` の作成
Supabaseクライアントを初期化し、他のファイルからインポートして使えるようにします。
* **役割**: データベース接続の初期化とエクスポート

```python
import os
from supabase import create_client, Client

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_ANON_KEY = os.environ.get("SUPABASE_ANON_KEY")

if not SUPABASE_URL or not SUPABASE_ANON_KEY:
    raise RuntimeError("Supabase of connection environment variables are not set. Check .env file.")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
```

---

### ② `backend/models.py` の作成
Pydanticデータモデルを1箇所にまとめます。
* **役割**: リクエストデータのバリデーション（検証）ルールの定義

```python
from uuid import UUID
from pydantic import BaseModel, Field

# 調子の登録用バリデーション
class ConditionCreate(BaseModel):
    score: int = Field(..., ge=1, le=100, description="調子の点数 (1〜100)")
    notes: str | None = None

# 愚痴の登録用バリデーション
class ComplaintCreate(BaseModel):
    content: str = Field(..., min_length=1, description="愚痴の本文")
    condition_id: UUID = Field(..., description="紐付ける調子データのID (UUID)")
```

---

### ③ `backend/routers/conditions.py` の作成
調子（conditions）に関連するAPIルート（GET/POST）を定義します。
* **準備**: `backend/` ディレクトリの中に `routers` という名前のフォルダをご自身で新規作成してください。
* **役割**: conditionsに関するエンドポイントルーティングの分割

```python
from fastapi import APIRouter, HTTPException
from database import supabase
from models import ConditionCreate

router = APIRouter(
    prefix="/conditions",
    tags=["conditions"]
)

# 調子の登録 (POST /conditions)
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
```

---

### ④ `backend/routers/complaints.py` の作成
愚痴（complaints）に関連するAPIルート（POST）を定義します。
* **場所**: `backend/routers/` フォルダの直下
* **役割**: complaintsに関するエンドポイントルーティングの分割

```python
from fastapi import APIRouter, HTTPException
from database import supabase
from models import ComplaintCreate

router = APIRouter(
    prefix="/complaints",
    tags=["complaints"]
)

# 愚痴の登録 (POST /complaints)
@router.post("")
def create_complaint(complaint: ComplaintCreate):
    try:
        response = supabase.table("complaints").insert({
            "content": complaint.content,
            "condition_id": str(complaint.condition_id)
        }).execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")
```

---

### ⑤ `backend/main.py` の書き換え
これまでに作ったルーター（`routers`）を `main.py` に読み込み（インポート）して合流させます。
* **役割**: アプリのエントリーポイントとCORS設定

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import conditions, complaints

app = FastAPI(title="condition-tracker API")

# CORS設定 (Next.jsからのアクセスを許可)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 分割したルーター（API窓口）をアプリ本体に登録（合流）
app.include_router(conditions.router)
app.include_router(complaints.router)

# ヘルスチェック
@app.get("/health")
def health_check():
    return {"status": "ok"}
```

---

## 次に行うこと（検証と次のステップ）

1. 上記の①〜⑤のファイルをすべて作成・上書き保存します。
2. ターミナルでコンテナを再起動（または自動でホットリロードされます）します。
3. 整理後も機能が壊れていないか、PowerShellからもう一度テストリクエストを送信して確認します。
   * **ヘルスチェック**:
     `Invoke-RestMethod -Uri "http://localhost:8000/health"` ＝ `{"status":"ok"}`
   * **調子一覧取得**:
     `Invoke-RestMethod -Uri "http://localhost:8000/conditions"` ＝ 過去に保存したデータが一覧で返ればOK！

---

## Step 6: Next.js基盤の構築の具体的な指示

このステップでは、フロントエンド（Next.js）のプロジェクトを初期化し、コンテナを正常に起動させて、ブラウザから初期画面を表示させます。

### 6-1. Next.jsプロジェクトの初期化（PowerShellでの実行）
1. PowerShellでプロジェクトのルートフォルダ（`condition_tracker/`）にいることを確認します。
2. 以下のコマンドを実行して、`frontend` フォルダに Next.js アプリを初期化します。
   ```powershell
   npx create-next-app@latest frontend
   ```
3. コマンドの実行中にいくつかの質問が表示されますので、以下のように矢印キーとエンターキーで選択してください。
   * **Would you like to use TypeScript?** › **Yes** (TypeScriptを使用します)
   * **Would you like to use ESLint?** › **Yes**
   * **Would you like to use Tailwind CSS?** › **No** (今回はVanilla CSSを使うため、Noを推奨します)
   * **Would you like to use `src/` directory?** › **Yes** (ご提示いただいた `src/app/...` という設計に合わせます)
   * **Would you like to use App Router? (recommended)** › **Yes**
   * **Would you like to customize the default import alias (@/*)?** › **No**

### 6-2. `frontend/Dockerfile` の確認
Next.jsの初期化が完了すると、`frontend/package.json` などのファイルが作成されます。
すでに配置してある `frontend/Dockerfile` は、この `package.json` が生成されたことで正常に動くようになります。

---

## 次に行うこと（検証と次のステップ）

1. 上記のNext.jsの初期化が完了したら、ターミナルでコンテナをビルド＆起動します。
   ```bash
   docker compose up --build
   ```
2. 今度は `backend` コンテナだけでなく、`frontend` コンテナもエラーで終了（Exited）せずに起動した状態（待機状態）が維持されることを確認します。
3. ブラウザで **`http://localhost:3000`** にアクセスし、Next.jsの初期画面（Welcome画面）が表示されることを確認します。

