from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from app.config import Settings
from app.database import connect, migrate
from app.routes import assets, knowledge, rows, styles


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        settings.files_dir.mkdir(parents=True, exist_ok=True)
        migrate(settings.database_url)
        app.state.engine = connect(settings.database_url)
        yield
        app.state.engine.dispose()

    app = FastAPI(title="Tech Pack Generator", lifespan=lifespan)
    app.state.settings = settings

    @app.middleware("http")
    async def no_content_sniffing(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type"],
    )
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts)

    for router in (assets.router, styles.router, *rows.routers, knowledge.router):
        app.include_router(router)
    return app


app = create_app()
