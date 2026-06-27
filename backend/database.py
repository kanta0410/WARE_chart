import os
from supabase import create_client, Client

# .env に書いた「住所」と「鍵」をOSの環境変数から取得します
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_ANON_KEY = os.environ.get("SUPABASE_ANON_KEY")

# 万が一設定が漏れていた場合は、安全のためにここでエラーを出してプログラムを止めます
if not SUPABASE_URL or not SUPABASE_ANON_KEY:
    raise RuntimeError("Supabaseの環境変数が設定されていません。.envファイルを確認してください。")

# 他のファイルでインポートして使えるように、supabaseオブジェクトを作成しておきます
supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
