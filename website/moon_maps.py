"""Draw docs/assets/moon.webp from NASA's maps of the moon. Only needed to change that picture.

    B=https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720
    curl -O $B/lroc_color_2k.jpg -O $B/ldem_16_uint.tif
    uv run --no-project --with numpy --with pillow --with tifffile --with imagecodecs \\
        python website/moon_maps.py lroc_color_2k.jpg ldem_16_uint.tif docs/assets/moon.webp

The maps are the CGI Moon Kit of NASA's Scientific Visualization Studio (https://svs.gsfc.nasa.gov/4720), from the cameras and
the laser of the Lunar Reconnaissance Orbiter. The picture has four squares with the side of the moon that faces the Earth:
its colour, then how much the ground leans to the right, up, and towards us. docs/assets/moon.js puts light on it.
"""

import sys

import numpy as np
import tifffile
from PIL import Image

SIZE = 512
RADIUS = SIZE / 2 - 2
RELIEF = 2.2  # steeper than it is, as the small craters are lost at this size
LEAN = 0.7  # the largest lean that is kept; moon.js has the same number


def look_up(image, row, column):
    """Values between the pixels. The map goes around, so its last column is beside the first."""
    height, width = image.shape[:2]
    row = np.clip(row, 0, height - 1.001)
    r, c = np.floor(row).astype(int), np.floor(column).astype(int)
    fr, fc = row - r, column - c
    if image.ndim == 3:
        fr, fc = fr[..., None], fc[..., None]
    left, right = c % width, (c + 1) % width
    top = image[r, left] * (1 - fc) + image[r, right] * fc
    bottom = image[r + 1, left] * (1 - fc) + image[r + 1, right] * fc
    return top * (1 - fr) + bottom * fr


def smaller(image, by):
    height, width = (x // by * by for x in image.shape)
    return (
        image[:height, :width].reshape(height // by, by, width // by, by).mean((1, 3))
    )


def main(colours, heights, out):
    colour = np.asarray(Image.open(colours).convert("RGB"), dtype=float)
    height = smaller(
        tifffile.imread(heights).astype(float) / 2000, 2
    )  # half metres to km

    y, x = np.mgrid[0:SIZE, 0:SIZE] + 0.5 - SIZE / 2
    x, y = x / RADIUS, -y / RADIUS
    edge = np.hypot(x, y)
    far = np.maximum(
        edge, 1
    )  # around the disc its edge goes on, so that it can be made smaller
    x, y = x / far, y / far
    z = np.sqrt(np.maximum(1 - x * x - y * y, 0))
    latitude, longitude = np.arcsin(y), np.arctan2(x, z)

    def on_disc(image):
        rows, columns = image.shape[:2]
        return look_up(
            image,
            (0.5 - latitude / np.pi) * rows - 0.5,
            (0.5 + longitude / (2 * np.pi)) * columns - 0.5,
        )

    # km up for each km to the north and to the east
    rows = len(height)
    step = np.pi / rows * 1737.4
    parallel = np.cos((0.5 - (np.arange(rows) + 0.5) / rows) * np.pi)[:, None]
    north = -np.gradient(height, axis=0) / step
    east = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (
        2 * step * np.maximum(parallel, 0.05)
    )
    north, east = on_disc(north) * RELIEF, on_disc(east) * RELIEF

    sin_lat, cos_lat, sin_lon, cos_lon = (
        np.sin(latitude),
        np.cos(latitude),
        np.sin(longitude),
        np.cos(longitude),
    )
    lean = [
        -(east * cos_lon - north * sin_lat * sin_lon),
        -(north * cos_lat),
        -(-east * sin_lon - north * sin_lat * cos_lon),
    ]
    squares = [on_disc(colour)] + [
        np.repeat((128 + 127 * np.clip(a / LEAN, -1, 1))[..., None], 3, 2) for a in lean
    ]
    for square in squares:
        square[edge > 1.05] = (
            128  # plain grey away from the disc; moon.js looks at the corner
        )
    Image.fromarray(np.clip(np.hstack(squares).round(), 0, 255).astype("uint8")).save(
        out, quality=86, method=6
    )


if __name__ == "__main__":
    main(*sys.argv[1:])
