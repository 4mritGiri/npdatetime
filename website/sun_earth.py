"""Draw docs/assets/sun.webp, earth.webp and full-moon.webp from photos of NASA. Only needed to change those pictures.

    curl -o sun.jpg https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0304.jpg
    curl -o earth.png https://svs.gsfc.nasa.gov/vis/a000000/a002900/a002915/bluemarble-2048.png
    uv run --no-project --with numpy --with pillow python website/sun_earth.py sun.jpg earth.png docs/assets

The sun is from the Solar Dynamics Observatory (courtesy of NASA/SDO and the AIA science team). It is taken in ultraviolet,
which has no colour, so the gold is chosen here. The Earth is the Blue Marble, seen from above the North Pole, as in the model
of the lunar month. The full moon is from docs/assets/moon.webp, see moon_maps.py.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

# From no light to the brightest
GOLD = [
    (0, (60, 14, 0)),
    (0.25, (196, 78, 4)),
    (0.5, (248, 150, 22)),
    (0.75, (255, 208, 84)),
    (1, (255, 250, 220)),
]
SUN_RADIUS = 408 / 1024  # of the photo


def sun(photo, size=320):
    image = Image.open(photo).convert("RGB")
    light = np.asarray(image, dtype=float)[..., :2].sum(2) / 510
    light = np.clip(light * 1.5, 0, 1) ** 0.7
    at = [x for x, _ in GOLD]
    colour = np.stack(
        [np.interp(light, at, [c[k] for _, c in GOLD]) for k in range(3)], 2
    )
    side = len(light)
    y, x = (np.mgrid[0:side, 0:side] + 0.5 - side / 2) / (side * SUN_RADIUS)
    far = np.hypot(x, y)
    # around the disc only its flames, which fade before the edge of the picture
    flames = np.clip(light * 1.1 - 0.12, 0, 1) * np.clip((1.14 - far) / 0.1, 0, 1)
    alpha = np.where(far < 1, 1, flames)
    full = np.dstack([colour, alpha * 255]).round().astype("uint8")
    return Image.fromarray(full, "RGBA").resize((size, size), Image.LANCZOS)


def earth(photo, size=160):
    world = np.asarray(Image.open(photo).convert("RGB"), dtype=float)
    big = size * 3
    y, x = (np.mgrid[0:big, 0:big] + 0.5 - big / 2) / (big / 2 - 3)
    far = np.hypot(x, y)
    latitude = np.arccos(np.minimum(far, 1))
    longitude = np.arctan2(
        x, y
    )  # Greenwich is below, and the Earth turns against the clock
    rows, columns = world.shape[:2]
    row = np.clip((0.5 - latitude / np.pi) * rows, 0, rows - 1).astype(int)
    column = ((0.5 + longitude / (2 * np.pi)) * columns).astype(int) % columns
    shade = 0.45 + 0.55 * np.sqrt(np.maximum(1 - far**2, 0))[..., None]
    colour = np.clip(world[row, column] * 1.25 * shade, 0, 255)
    full = np.dstack([colour, (far < 1) * 255.0]).astype("uint8")
    return Image.fromarray(full, "RGBA").resize((size, size), Image.LANCZOS)


def full_moon(maps, size=48):
    photo = np.asarray(
        Image.open(maps).convert("RGB").crop((0, 0, 512, 512)), dtype=float
    )
    y, x = (np.mgrid[0:512, 0:512] + 0.5 - 256) / 254
    full = np.dstack([photo, (np.hypot(x, y) < 1) * 255.0]).astype("uint8")
    return Image.fromarray(full, "RGBA").resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    sun_photo, earth_photo, folder = sys.argv[1:]
    out = Path(folder)
    sun(sun_photo).save(out / "sun.webp", quality=84, method=6)
    earth(earth_photo).save(out / "earth.webp", quality=88, method=6)
    full_moon(out / "moon.webp").save(out / "full-moon.webp", quality=88, method=6)
