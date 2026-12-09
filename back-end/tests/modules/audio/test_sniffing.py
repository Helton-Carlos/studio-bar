import pytest

from app.modules.audio.sniffing import normalize_declared_type, sniff_content_type


@pytest.mark.parametrize(
    ("header", "expected"),
    [
        (b"\x1a\x45\xdf\xa3\x00", "audio/webm"),
        (b"OggS\x00\x02", "audio/ogg"),
        (b"\x00\x00\x00\x18ftypmp42", "audio/mp4"),
        (b"ID3\x04\x00", "audio/mpeg"),
        (b"\xff\xfb\x90\x00", "audio/mpeg"),
        (b"RIFF\x00\x00\x00\x00WAVEfmt ", "audio/wav"),
        (b"RIFF\x00\x00\x00\x00AVI LIST", None),
        (b"", None),
        (b"MZ\x90\x00", None),
    ],
)
def test_sniff_content_type(header: bytes, expected: str | None) -> None:
    assert sniff_content_type(header) == expected


@pytest.mark.parametrize(
    ("declared", "expected"),
    [
        ("audio/webm;codecs=opus", "audio/webm"),
        ("Audio/WAV", "audio/wav"),
        ("audio/x-wav", "audio/wav"),
        ("audio/mp3", "audio/mpeg"),
        ("video/webm", "audio/webm"),
        (None, None),
        ("", None),
    ],
)
def test_normalize_declared_type(declared: str | None, expected: str | None) -> None:
    assert normalize_declared_type(declared) == expected
