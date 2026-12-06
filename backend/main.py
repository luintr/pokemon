"""
Pokemon API Proxy - FastAPI backend that proxies requests to PokeAPI.
Use this backend instead of calling https://pokeapi.co directly.
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import httpx

POKEAPI_BASE = "https://pokeapi.co/api/v2"

app = FastAPI(
    title="Pokemon API Proxy",
    description="Proxy layer for PokeAPI - call this backend instead of pokeapi.co",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "message": "Pokemon API Proxy",
        "docs": "/docs",
        "proxy_base": "/api/v2",
        "example": "/api/v2/pokemon/1",
    }


@app.api_route("/api/v2/{path:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH"])
async def proxy_to_pokeapi(request: Request, path: str):
    """Proxy any /api/v2/* request to PokeAPI."""
    url = f"{POKEAPI_BASE}/{path}"
    if request.url.query:
        url = f"{url}?{request.url.query}"

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.request(
            method=request.method,
            url=url,
            headers={
                k: v
                for k, v in request.headers.items()
                if k.lower() not in ("host", "content-length")
            },
            content=(
                await request.body()
                if request.method in ("POST", "PUT", "PATCH")
                else None
            ),
        )

    from fastapi.responses import Response

    return Response(
        content=response.content,
        status_code=response.status_code,
        headers=dict(response.headers),
        media_type=response.headers.get("content-type"),
    )

@app.get("/pokemon/{id}")
async def get_pokemon(id: int):
    return {
        "message": "Pokemon",
        "id": id,
    }