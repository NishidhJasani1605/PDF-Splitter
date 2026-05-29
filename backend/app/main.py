from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.services.document_service import get_document_service


@asynccontextmanager
async def lifespan(_: FastAPI):
    configure_logging()
    get_document_service().initialize()
    yield


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="3.0.0",
    description="Local-first PDF processing platform with lossless PDF splitting and high-fidelity editable DOCX export.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)
app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.get("/", tags=["root"])
async def root() -> dict[str, str]:
    return {
        "message": "Local PDF Splitter backend is running with lossless PDF and high-fidelity editable DOCX support.",
        "docs": "/docs",
    }
