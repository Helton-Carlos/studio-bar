from datetime import datetime

from app.core.schemas import CamelModel


class UserOut(CamelModel):
    id: str
    email: str
    created_at: datetime
