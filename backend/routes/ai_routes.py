import logging
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, validator
from typing import List, Optional
from services.ai_service import AIService

logger = logging.getLogger("ai_routes")
router = APIRouter()


class ChatRequest(BaseModel):
    prompt: str
    images: Optional[List[str]] = None
    model: Optional[str] = 'codellama'
    code_context: Optional[str] = None

    @validator('prompt')
    def prompt_not_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('Prompt cannot be empty')
        return v

    @validator('model')
    def model_valid(cls, v):
        allowed = {'codellama', 'llama3', 'llama3.2', 'mistral', 'deepseek-coder'}
        if v and v not in allowed:
            logger.warning(f"Non-standard model requested: {v}")
        return v or 'codellama'


@router.post("/chat")
async def chat_with_ai(request: ChatRequest):
    """Non-streaming endpoint for AI chat. Used by editor actions (fix, optimize, generate)."""
    logger.info(f"POST /ai/chat model={request.model} prompt_len={len(request.prompt)}")
    try:
        response = AIService.get_ai_response(
            prompt=request.prompt,
            images=request.images,
            model=request.model,
            code_context=request.code_context
        )
        return {"response": response}
    except RuntimeError as e:
        logger.error(f"AI service error: {e}")
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error in /chat: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("/chat/stream")
async def stream_chat_with_ai(request: ChatRequest):
    """Streaming endpoint for AI chat. Returns Server-Sent Events (SSE)."""
    logger.info(f"POST /ai/chat/stream model={request.model} prompt_len={len(request.prompt)}")
    try:
        return StreamingResponse(
            AIService.stream_ai_response(
                prompt=request.prompt,
                images=request.images,
                model=request.model,
                code_context=request.code_context
            ),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            }
        )
    except RuntimeError as e:
        logger.error(f"AI service error in stream: {e}")
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error in /chat/stream: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")