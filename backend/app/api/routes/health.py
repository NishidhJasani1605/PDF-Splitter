from fastapi import APIRouter

from app.schemas.document import HealthResponse
from app.utils.time_utils import utc_now

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse(status="ok", timestamp=utc_now())
