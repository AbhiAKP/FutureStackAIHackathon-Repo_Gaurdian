from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
import httpx
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Llama Model Runner", description="API for running Llama models via Cerebras Inference")

# Environment variables
CEREBRAS_API_KEY = os.getenv("CEREBRAS_API_KEY")
LLAMA_MODEL_ID = os.getenv("LLAMA_MODEL_ID", "llama-3.3-70b")
CEREBRAS_API_URL = "https://api.cerebras.ai/v1/chat/completions"

class LlamaRequest(BaseModel):
    messages: list
    model: Optional[str] = LLAMA_MODEL_ID
    temperature: Optional[float] = 0.7
    max_tokens: Optional[int] = 1024
    stream: Optional[bool] = False

class LlamaResponse(BaseModel):
    id: str
    object: str
    created: int
    model: str
    choices: list
    usage: Dict[str, int]

@app.post("/chat/completions", response_model=LlamaResponse)
async def chat_completions(request: LlamaRequest):
    """
    Proxy to Cerebras API for Llama model inference
    """
    if not CEREBRAS_API_KEY:
        raise HTTPException(status_code=500, detail="CEREBRAS_API_KEY not configured")
    
    headers = {
        "Authorization": f"Bearer {CEREBRAS_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = request.dict()
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                CEREBRAS_API_URL,
                json=payload,
                headers=headers,
                timeout=30.0
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            raise HTTPException(status_code=500, detail=f"Error calling Cerebras API: {str(e)}")

@app.get("/health")
async def health_check():
    """
    Health check endpoint
    """
    return {"status": "healthy", "model": LLAMA_MODEL_ID}
