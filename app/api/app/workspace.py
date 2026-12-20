from typing import Annotated

from fastapi import Depends


def current_workspace() -> str:
    return "local"


WorkspaceId = Annotated[str, Depends(current_workspace)]
