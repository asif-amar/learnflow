from fastapi import FastAPI
from contextlib import asynccontextmanager
from .db import prisma
from .routes import topics, posts, feed, saved, upload, admin

@asynccontextmanager
async def lifespan(app: FastAPI):
    await prisma.connect()
    yield
    await prisma.disconnect()

app = FastAPI(
    title="LearnFlow API",
    description="Backend for LearnFlow",
    version="0.1.0",
    lifespan=lifespan
)

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Admin Console
        "http://localhost:8081",  # Expo Web (Mobile App Dev)
        "http://localhost:3000",  # Alternate React Port
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
# Include routers
app.include_router(topics.router)
app.include_router(posts.router)
app.include_router(feed.router)
app.include_router(saved.router)
app.include_router(upload.router)
app.include_router(admin.router)

# Static files
from fastapi.staticfiles import StaticFiles
import os
os.makedirs("public", exist_ok=True)
app.mount("/public", StaticFiles(directory="public"), name="public")

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "learnflow-backend"}
