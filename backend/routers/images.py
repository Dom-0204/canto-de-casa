"""Product photo uploads: stored in Mongo, served publicly with immutable caching."""

import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile

from lib.auth import require_roles
from lib.db import db

router = APIRouter()

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES = 5 * 1024 * 1024


@router.post(
    "/images",
    status_code=201,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def upload_image(file: UploadFile = File(...)):
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Use uma imagem JPG, PNG ou WebP")
    data = await file.read()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Arquivo vazio")
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=400, detail="Imagem muito grande (máx. 5 MB)")
    image_id = str(uuid.uuid4())
    await db.images.insert_one({"id": image_id, "data": data, "content_type": content_type})
    return {"id": image_id, "url": f"/api/images/{image_id}"}


@router.get("/images/{image_id}")
async def get_image(image_id: str):
    doc = await db.images.find_one({"id": image_id}, {"data": 1, "content_type": 1})
    if not doc:
        raise HTTPException(status_code=404, detail="Imagem não encontrada")
    return Response(
        content=doc["data"],
        media_type=doc.get("content_type", "image/jpeg"),
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )
