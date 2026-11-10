from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import init_db_pool, close_db_pool
from app.routes.api import api_router

logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("dbms_backend")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize DB Pool configuration
    logger.info("Starting up DBMS Sales & Inventory Backend...")
    init_db_pool()
    yield
    # Shutdown: Close DB Pool if active
    logger.info("Shutting down DBMS Sales & Inventory Backend...")
    close_db_pool()


app = FastAPI(
    title="DBMS Sales & Inventory Management API",
    description="Backend API for Sales and Inventory Management System (PostgreSQL)",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include main router
app.include_router(api_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to DBMS Sales & Inventory Management API",
        "docs": "/docs",
        "health": "/api/health",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)

