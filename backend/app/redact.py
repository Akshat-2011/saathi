"""Port of web/js/redact.js (redactText). Keep the patterns identical."""
import re

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", re.ASCII)
_PHONE = re.compile(r"(?<![0-9०-९])(?:\+91[\s-]?|[0०])?[0-9०-९]{5}[\s-]?[0-9०-९]{5}(?![0-9०-९])")
_CODE = re.compile(r"(?<![0-9०-९\[])[0-9०-९]{4,6}(?![0-9०-९])")


def redact_text(s) -> str:
    if not isinstance(s, str):
        return ""
    s = _EMAIL.sub("[ईमेल]", s)
    s = _PHONE.sub("[फ़ोन]", s)
    return _CODE.sub("[कोड]", s)
