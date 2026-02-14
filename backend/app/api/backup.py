"""Backup and export API endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from app.database import get_db
from app.utils.backup import BackupManager

router = APIRouter()

# ==================== Pydantic Schemas ====================

class BackupInfo(BaseModel):
    filename: str
    size_bytes: int
    created_at: str

class ExportRequest(BaseModel):
    profile_id: int

# ==================== Endpoints ====================

@router.post("/create")
async def create_backup():
    """Create a new database backup."""
    try:
        manager = BackupManager()
        backup_path = manager.create_backup()

        return {
            "success": True,
            "message": "Backup created successfully",
            "backup_path": backup_path
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Backup failed: {str(e)}")


@router.get("/list", response_model=List[BackupInfo])
async def list_backups():
    """List all available backups."""
    try:
        manager = BackupManager()
        backups = manager.get_backup_info()
        return backups
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list backups: {str(e)}")


@router.post("/export/profile")
async def export_profile(request: ExportRequest, db: Session = Depends(get_db)):
    """Export profile data as JSON."""
    try:
        manager = BackupManager()
        export_path = manager.export_profile_to_file(db, request.profile_id)

        return {
            "success": True,
            "message": "Profile data exported successfully",
            "export_path": export_path
        }
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")


@router.get("/export/profile/{profile_id}/download")
async def download_profile_export(profile_id: int, db: Session = Depends(get_db)):
    """Download profile export as JSON file."""
    try:
        manager = BackupManager()
        export_data = manager.export_profile_data(db, profile_id)

        # Return JSON directly for download
        profile_name = export_data['profile']['name'].replace(' ', '_')
        filename = f"{profile_name}_export.json"

        return JSONResponse(
            content=export_data,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")


@router.get("/stats")
async def get_backup_stats():
    """Get backup statistics."""
    try:
        manager = BackupManager()
        backups = manager.get_backup_info()

        total_size = sum(b['size_bytes'] for b in backups)

        return {
            "total_backups": len(backups),
            "total_size_bytes": total_size,
            "total_size_mb": round(total_size / (1024 * 1024), 2),
            "latest_backup": backups[0] if backups else None
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get stats: {str(e)}")
