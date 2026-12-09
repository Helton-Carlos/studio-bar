from pathlib import Path

CONTENT_TYPE_EXTENSIONS: dict[str, str] = {
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "mp4",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
}

HEADER_BYTES = 16


def sniff_content_type(header: bytes) -> str | None:
    if header.startswith(b"\x1a\x45\xdf\xa3"):
        return "audio/webm"
    if header.startswith(b"OggS"):
        return "audio/ogg"
    if header[4:8] == b"ftyp":
        return "audio/mp4"
    if header.startswith(b"ID3") or (len(header) >= 2 and header[0] == 0xFF and header[1] & 0xE0 == 0xE0):
        return "audio/mpeg"
    if header.startswith(b"RIFF") and header[8:12] == b"WAVE":
        return "audio/wav"
    return None


def normalize_declared_type(declared: str | None) -> str | None:
    if not declared:
        return None
    base = declared.split(";", 1)[0].strip().lower()
    aliases = {"audio/x-wav": "audio/wav", "audio/wave": "audio/wav", "audio/mp3": "audio/mpeg", "video/webm": "audio/webm"}
    return aliases.get(base, base)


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
