"""Write docs/assets/stars.json, the stars of the sky map. Only needed to change that file.

    git clone --depth 1 https://github.com/ofrohn/d3-celestial
    python website/star_maps.py d3-celestial/data docs/assets/stars.json

The data are from d3-celestial by Olaf Frohn: stars of the XHIP catalogue, lines and names of the constellations, and the
Milky Way after J. R. Vieira. Its licence (BSD, 3 clauses) asks to keep its notice, so that goes into the file.

stars: ascension, declination (hundredths of a degree, for the year 2000), magnitude and colour (B-V) in tenths, name
constellations: name, Latin short name, ascension and declination of the name, lines
patterns: name, lines
milkyWay: ascension, declination, brightness from 1 to 5
"""

import json
import math
import sys
from pathlib import Path

FAINTEST = 5.5
# Patterns that people look for
PATTERNS = {
    "BigDipper",
    "LittleDipper",
    "Belt",
    "SummerTriangle",
    "WinterTriangle",
    "PegasusSquare",
    "SouthernCross",
    "Teapot",
}


def main(data, out):
    def features(name):
        return json.loads((Path(data) / name).read_text())["features"]

    def point(p):
        return [round(p[0] % 360 * 100) % 36000, round(p[1] * 100)]

    def lines(feature):
        return [
            [x for p in line for x in point(p)]
            for line in feature["geometry"]["coordinates"]
        ]

    names = json.loads((Path(data) / "starnames.json").read_text())
    stars = []
    for star in sorted(features("stars.6.json"), key=lambda x: x["properties"]["mag"]):
        magnitude = star["properties"]["mag"]
        if magnitude > FAINTEST:
            break
        name = names.get(str(star["id"]), {}).get("name", "")
        colour = round(float(star["properties"]["bv"] or 0.6) * 10)
        stars.append(
            point(star["geometry"]["coordinates"])
            + [round(magnitude * 10), colour]
            + [name] * bool(name)
        )

    drawn = {}
    for x in features("constellations.lines.json"):
        drawn.setdefault(x["id"], []).extend(lines(x))
    constellations = []
    for x in features("constellations.json"):
        if x["id"] in drawn:
            # Serpens has two parts, with one name here
            constellations.append(
                [
                    x["properties"]["name"].removesuffix(" Caput"),
                    x["id"],
                    *point(x["geometry"]["coordinates"]),
                    drawn.pop(x["id"]),
                ]
            )
    assert not drawn, drawn.keys()

    patterns = [
        [x["properties"]["n"], lines(x)]
        for x in features("asterisms.json")
        if x["id"] in PATTERNS
    ]

    licence = (
        Path(data).parent / "LICENSE"
        if (Path(data).parent / "LICENSE").exists()
        else Path(data) / "LICENSE"
    ).read_text()
    result = {
        "source": "https://github.com/ofrohn/d3-celestial",
        "licence": licence,
        "stars": stars,
        "constellations": constellations,
        "patterns": patterns,
        "milkyWay": milky_way(features("mw.json")),
    }
    Path(out).write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
    )
    print({k: len(v) for k, v in result.items()})


def milky_way(levels):
    """Even points over the sky, each with how many of the outlines are around it."""
    shapes = [by_degree(x) for x in levels]
    points = []
    count = 9000
    for i in range(count):
        declination = math.degrees(math.asin(1 - (2 * i + 1) / count))
        ascension = i * 137.50776405 % 360
        inside = sum(is_inside(shape, ascension, declination) for shape in shapes)
        if inside:
            points.append([round(ascension * 10), round(declination * 10), inside])
    return points


def by_degree(level):
    """The pieces of an outline that are in each degree of ascension."""
    degrees = [[] for _ in range(360)]
    for polygon in level["geometry"]["coordinates"]:
        for ring in polygon:
            for (a, d), (b, e) in zip(ring, ring[1:] + ring[:1]):
                b = a + (b - a + 180) % 360 - 180
                for degree in range(math.floor(min(a, b)), math.floor(max(a, b)) + 1):
                    degrees[degree % 360].append((a, d, b, e))
    return degrees


def is_inside(degrees, ascension, declination):
    """Count the outlines on the way to the north pole along the meridian; the Milky Way does not reach it."""
    crossed = 0
    for a, d, b, e in degrees[int(ascension)]:
        a, b = ((x - ascension + 180) % 360 - 180 for x in (a, b))
        if (a > 0) != (b > 0) and d + (e - d) * a / (a - b) > declination:
            crossed += 1
    return crossed % 2 == 1


if __name__ == "__main__":
    main(*sys.argv[1:])
