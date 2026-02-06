import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .db import prisma
from .routes import topics, posts, feed, saved, upload, admin, admin_generation

@asynccontextmanager
async def lifespan(app: FastAPI):
    await prisma.connect()
    yield
    await prisma.disconnect()

app = FastAPI(
    title="LearnFlow API",
    description="Backend for LearnFlow",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(topics.router)
app.include_router(posts.router)
app.include_router(feed.router)
app.include_router(saved.router)
app.include_router(upload.router)
app.include_router(admin.router)
app.include_router(admin_generation.router)

# Static files
os.makedirs("public", exist_ok=True)
app.mount("/public", StaticFiles(directory="public"), name="public")

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "learnflow-backend"}
