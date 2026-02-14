"""FastAPI main application."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.database import init_db
import os

# Initialize database on startup
init_db()

# Create FastAPI app
app = FastAPI(
    title="Typing Practice App",
    description="Adaptive typing practice application with gamification",
    version="1.0.0"
)

# CORS middleware for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8000", "http://127.0.0.1:8000",
        "http://localhost:8001", "http://127.0.0.1:8001"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files (frontend)
frontend_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "frontend")
if os.path.exists(frontend_path):
    app.mount("/static", StaticFiles(directory=frontend_path), name="static")

# Import and include routers
from app.api import profiles, practice, content, achievements, analytics, backup

app.include_router(profiles.router, prefix="/api/profiles", tags=["profiles"])
app.include_router(practice.router, prefix="/api/sessions", tags=["sessions"])
app.include_router(content.router, prefix="/api/content", tags=["content"])
app.include_router(achievements.router, prefix="/api/achievements", tags=["achievements"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])
app.include_router(backup.router, prefix="/api/backup", tags=["backup"])

@app.get("/")
async def root():
    """Root endpoint - serves frontend."""
    return {"message": "Typing Practice App API", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}
