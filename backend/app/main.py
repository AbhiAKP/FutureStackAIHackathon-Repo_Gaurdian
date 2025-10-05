from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import repos, scan, fix, report, history, export, push

app = FastAPI(title="Repo Guardian API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(repos.router)
app.include_router(scan.router)
app.include_router(fix.router)
app.include_router(report.router)
app.include_router(history.router)
app.include_router(export.router)
app.include_router(push.router)

@app.get("/")
async def root():
    return {"status": "Repo Guardian backend running"}
