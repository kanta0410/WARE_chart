"""Write and seed requests must present the API_TOKEN environment variable."""

import os
import secrets

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

_bearer = HTTPBearer(auto_error=False)


def require_api_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> None:
    expected = os.environ.get("API_TOKEN", "").strip()
    if not expected:
        raise HTTPException(status_code=503, detail="API token is not configured")

    provided = credentials.credentials if credentials is not None else ""
    if not provided or not secrets.compare_digest(
        provided.encode("utf-8"),
        expected.encode("utf-8"),
    ):
        raise HTTPException(
            status_code=401,
            detail="Unauthorized",
            headers={"WWW-Authenticate": "Bearer"},
        )
