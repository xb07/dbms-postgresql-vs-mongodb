from fastapi import APIRouter
from app.routes.health import router as health_router
from app.routes.customers import router as customers_router
from app.routes.orders import router as orders_router
from app.routes.products import router as products_router
from app.routes.stock import router as stock_router
from app.routes.reports import router as reports_router

api_router = APIRouter(prefix="/api")
api_router.include_router(health_router)
api_router.include_router(products_router)
api_router.include_router(customers_router)
api_router.include_router(orders_router)
api_router.include_router(stock_router)
api_router.include_router(reports_router)

