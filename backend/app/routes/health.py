from fastapi import APIRouter
from typing import Dict, Any

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=Dict[str, Any])
def health_check() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "dbms-sales-app-backend",
        "version": "1.0.0",
        "details": "FastAPI bootstrap ready",
    }

