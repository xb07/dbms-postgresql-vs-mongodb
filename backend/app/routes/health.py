from fastapi import APIRouter, HTTPException, status
from typing import Dict, Any
from app.core.database import get_pool

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=Dict[str, Any])
def health_check() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "dbms-sales-app-backend",
        "version": "1.0.0",
        "details": "Application process is running",
    }


@router.get("/ready", response_model=Dict[str, Any])
def readiness_check() -> Dict[str, Any]:
    pool = get_pool()
    if pool is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Database is unavailable")
    try:
        with pool.connection(timeout=2.0) as conn:
            conn.execute("SELECT 1")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is unavailable",
        ) from None
    return {
        "status": "ok",
        "service": "dbms-sales-app-backend",
        "version": "1.0.0",
        "details": "Database is ready",
    }

