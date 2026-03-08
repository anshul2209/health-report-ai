import base64
import io
from pathlib import Path

from PIL import Image

MAX_SIDE = 1024


def load_image_as_base64(image_path: Path) -> str:
    """Load an image, downscale to MAX_SIDE on the long side, and return base64."""
    with Image.open(image_path) as img:
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")

        img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)

        buffer = io.BytesIO()
        fmt = "JPEG" if image_path.suffix.lower() in (".jpg", ".jpeg") else "PNG"
        img.save(buffer, format=fmt, quality=85)
        buffer.seek(0)

        return base64.b64encode(buffer.read()).decode("utf-8")
