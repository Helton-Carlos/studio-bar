from pathlib import Path


class AudioStorage:
    def __init__(self, root: Path) -> None:
        self.root = root.resolve()

    def path_for(self, user_id: str, track_id: str) -> Path:
        target = (self.root / user_id / track_id).resolve()
        if not target.is_relative_to(self.root):
            raise ValueError("Invalid storage path")
        return target

    def exists(self, user_id: str, track_id: str) -> bool:
        return self.path_for(user_id, track_id).is_file()

    def delete(self, user_id: str, track_id: str) -> None:
        self.path_for(user_id, track_id).unlink(missing_ok=True)

    def delete_many(self, user_id: str, track_ids: list[str]) -> None:
        for track_id in track_ids:
            self.delete(user_id, track_id)
