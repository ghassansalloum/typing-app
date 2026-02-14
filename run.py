#!/usr/bin/env python3
"""Launch script for the Typing Practice App."""
import sys
import os

# Add backend directory to Python path
backend_path = os.path.join(os.path.dirname(__file__), 'backend')
sys.path.insert(0, backend_path)

if __name__ == "__main__":
    import uvicorn

    print("🚀 Starting Typing Practice App...")
    print("📍 Backend path:", backend_path)
    print("🌐 Server will be available at: http://127.0.0.1:8000")
    print("📚 API docs at: http://127.0.0.1:8000/docs")
    print("")

    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        reload_dirs=[backend_path]
    )
