from fastapi import APIRouter, Depends, File, Response, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from app.schemas.document import CapabilitiesResponse, SessionResponse, SplitRequest, SplitResponse
from app.services.document_service import DocumentService, get_document_service

router = APIRouter(tags=["documents"])


@router.get("/documents/capabilities", response_model=CapabilitiesResponse)
async def get_document_capabilities(
    service: DocumentService = Depends(get_document_service),
) -> CapabilitiesResponse:
    return await run_in_threadpool(service.get_capabilities)


@router.post(
    "/documents/upload",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    file: UploadFile = File(...),
    service: DocumentService = Depends(get_document_service),
) -> SessionResponse:
    try:
        return await run_in_threadpool(service.upload_document, file)
    finally:
        await file.close()


@router.get("/documents/{session_id}", response_model=SessionResponse)
async def get_document_session(
    session_id: str,
    service: DocumentService = Depends(get_document_service),
) -> SessionResponse:
    return await run_in_threadpool(service.get_session, session_id)


@router.post("/documents/{session_id}/split", response_model=SplitResponse)
async def split_document(
    session_id: str,
    payload: SplitRequest,
    service: DocumentService = Depends(get_document_service),
) -> SplitResponse:
    return await run_in_threadpool(service.split_document, session_id, payload)


@router.get("/downloads/{session_id}/{file_id}", response_class=FileResponse, tags=["downloads"])
async def download_generated_file(
    session_id: str,
    file_id: str,
    service: DocumentService = Depends(get_document_service),
) -> FileResponse:
    result = await run_in_threadpool(service.resolve_download, session_id, file_id)
    return FileResponse(
        path=result.path,
        media_type=result.media_type,
        filename=result.filename,
    )


@router.delete("/documents/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document_session(
    session_id: str,
    service: DocumentService = Depends(get_document_service),
) -> Response:
    await run_in_threadpool(service.delete_session, session_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
