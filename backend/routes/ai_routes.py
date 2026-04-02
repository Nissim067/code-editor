from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.ai_service import AIService

router = APIRouter()

class ChatRequest(BaseModel):
    prompt: str
    images: Optional[List[str]] = None
    model: Optional[str] = 'codellama'
    code_context: Optional[str] = None

@router.post("/chat")
async def chat_with_ai(request: ChatRequest):
    """
    Endpoint for initiating a chat conversation with an AI model.
    """
    try:
        response = AIService.get_ai_response(
            prompt=request.prompt, 
            images=request.images, 
            model=request.model, 
            code_context=request.code_context
        )
        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))