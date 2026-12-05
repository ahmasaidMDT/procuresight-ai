from pathlib import Path

from fastapi.staticfiles import StaticFiles

from procuresight_ai.api import app

frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"

# Register the website after the API routes so /predict still reaches FastAPI.
app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")