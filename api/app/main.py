from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from urllib.parse import urlsplit

from fastapi import APIRouter, FastAPI, Request
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import Settings
from app.database import connect, migrate
from app.routes import assets, assist, drawings, figures, knowledge, labels, library, rows, styles

PAGE_POLICY = "; ".join(
    (
        "default-src 'self'",
        "img-src 'self' blob: data:",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self' data:",
        "frame-ancestors 'none'",
    )
)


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
    async def browser_safety(request: Request, call_next):
        origin = request.headers.get("origin")
        if origin and urlsplit(origin).hostname not in settings.allowed_hosts:
            return JSONResponse({"detail": "Requests from other websites are refused"}, 403)
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        if request.url.path != "/docs":
            response.headers["Content-Security-Policy"] = PAGE_POLICY
        return response

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts)

    api = APIRouter(prefix="/api")
    for router in (
        library.router,
        assets.router,
        styles.router,
        figures.router,
        figures.detail_images,
        drawings.router,
        labels.router,
        assist.router,
        *rows.routers,
        knowledge.router,
    ):
        api.include_router(router)
    app.include_router(api)
    if settings.web_dir.is_dir():
        app.mount("/", StaticFiles(directory=settings.web_dir, html=True))
    return app


app = create_app()
