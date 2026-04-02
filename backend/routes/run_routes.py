from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.execution_service import ExecutionService

router = APIRouter()

class RunRequest(BaseModel):
    code: str
    stdin: Optional[str] = ""

@router.post("/python")
async def run_python_code(request: RunRequest):
    """
    Endpoint for executing Python code provided by the user.
    """
    try:
        result = ExecutionService.run_python_script(request.code, request.stdin)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

