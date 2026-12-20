from functools import cached_property
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="TPG_", env_file=".env")

    data_dir: Path = Path("data")
    max_upload_bytes: int = 30_000_000
    max_pixels: int = 60_000_000
    allowed_hosts: list[str] = ["localhost", "127.0.0.1"]
    web_dir: Path = Path(__file__).parent.parent.parent / "web" / "dist"

    @cached_property
    def files_dir(self) -> Path:
        return self.data_dir / "files"

    @cached_property
    def database_url(self) -> str:
        return f"sqlite:///{self.data_dir / 'tech_packs.db'}"
