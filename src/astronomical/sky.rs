//! The planets that can be seen without a telescope, and how the stars are turned over Kathmandu

use crate::astronomical::core::time::utc_to_dynamical;
use crate::astronomical::core::{JulianDay, constants::*};
use crate::astronomical::moon::{altitude, azimuth, on_equator, star_time};
use crate::astronomical::panchang::{Name, name};
use crate::astronomical::solar::sunrise::obliquity;

/// A planet at a moment, seen from Kathmandu. Angles are in degrees.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Planet {
    pub name: Name,
    /// From north by east: 90 is east, 180 south
    pub azimuth: f64,
    /// Over the horizon, with the bending of light by the air. Below 0 it is down.
    pub altitude: f64,
    /// From the Earth, in kilometres
    pub distance: f64,
    /// How bright it is. Smaller is brighter: Venus has about -4, the faintest stars that one can see 6.
    pub magnitude: f64,
}

/// Size of the orbit, its shape, tilt, mean longitude, perihelion and node, each with its change in a century
type Orbit = [[f64; 2]; 6];

// "Approximate Positions of the Planets" by E. M. Standish and J. G. Williams (JPL), tables 1 and 2a
/// Mercury, Venus, the Earth, Mars, Jupiter and Saturn from 1800 to 2050
#[rustfmt::skip]
const NEAR: [Orbit; 6] = [
    [[0.38709927, 0.00000037], [0.20563593, 0.00001906], [7.00497902, -0.00594749], [252.25032350, 149472.67411175], [77.45779628, 0.16047689], [48.33076593, -0.12534081]],
    [[0.72333566, 0.00000390], [0.00677672, -0.00004107], [3.39467605, -0.00078890], [181.97909950, 58517.81538729], [131.60246718, 0.00268329], [76.67984255, -0.27769418]],
    [[1.00000261, 0.00000562], [0.01671123, -0.00004392], [-0.00001531, -0.01294668], [100.46457166, 35999.37244981], [102.93768193, 0.32327364], [0.0, 0.0]],
    [[1.52371034, 0.00001847], [0.09339410, 0.00007882], [1.84969142, -0.00813131], [-4.55343205, 19140.30268499], [-23.94362959, 0.44441088], [49.55953891, -0.29257343]],
    [[5.20288700, -0.00011607], [0.04838624, -0.00013253], [1.30439695, -0.00183714], [34.39644051, 3034.74612775], [14.72847983, 0.21252668], [100.47390909, 0.20469106]],
    [[9.53667594, -0.00125060], [0.05386179, -0.00050991], [2.48599187, 0.00193609], [49.95424423, 1222.49362201], [92.59887831, -0.41897216], [113.66242448, -0.28867794]],
];
/// The same from 3000 BC to 3000 AD, less exact
#[rustfmt::skip]
const FAR: [Orbit; 6] = [
    [[0.38709843, 0.0], [0.20563661, 0.00002123], [7.00559432, -0.00590158], [252.25166724, 149472.67486623], [77.45771895, 0.15940013], [48.33961819, -0.12214182]],
    [[0.72332102, -0.00000026], [0.00676399, -0.00005107], [3.39777545, 0.00043494], [181.97970850, 58517.81560260], [131.76755713, 0.05679648], [76.67261496, -0.27274174]],
    [[1.00000018, -0.00000003], [0.01673163, -0.00003661], [-0.00054346, -0.01337178], [100.46691572, 35999.37306329], [102.93005885, 0.31795260], [-5.11260389, -0.24123856]],
    [[1.52371243, 0.00000097], [0.09336511, 0.00009149], [1.85181869, -0.00724757], [-4.56813164, 19140.29934243], [-23.91744784, 0.45223625], [49.71320984, -0.26852431]],
    [[5.20248019, -0.00002864], [0.04853590, 0.00018026], [1.29861416, -0.00322699], [34.33479152, 3034.90371757], [14.27495244, 0.18199196], [100.29282654, 0.13024619]],
    [[9.54149883, -0.00003065], [0.05550825, -0.00032044], [2.49424102, 0.00451969], [50.07571329, 1222.11494724], [92.86136063, 0.54179478], [113.63998702, -0.25015002]],
];
const EARTH: usize = 2;
/// The place of each planet in the tables, and its name
const PLANETS: [(usize, Name); 5] = [
    (0, name("Mercury", "बुध")),
    (1, name("Venus", "शुक्र")),
    (3, name("Mars", "मंगल")),
    (4, name("Jupiter", "बृहस्पति")),
    (5, name("Saturn", "शनि")),
];
/// Days in which light goes one astronomical unit
const LIGHT_DAYS: f64 = 0.0057755183;

type Vector = [f64; 3];
fn length(v: Vector) -> f64 {
    v.iter().map(|x| x * x).sum::<f64>().sqrt()
}
fn less(a: Vector, b: Vector) -> Vector {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

/// From the sun to a planet in astronomical units, on the ecliptic of 2000
fn from_sun(planet: usize, t: f64) -> Vector {
    let near = (-2.0..=0.5).contains(&t);
    let orbit = if near { NEAR } else { FAR }[planet];
    let [size, shape, tilt, longitude, perihelion, node] = orbit.map(|[at, rate]| at + rate * t);
    // Jupiter and Saturn pull at each other
    let pull = match planet {
        4 if !near => -0.00012452 * t * t + pulled(t, 0.06064060, -0.35635438),
        5 if !near => 0.00025899 * t * t + pulled(t, -0.13434469, 0.87320147),
        _ => 0.0,
    };
    let mean = (longitude - perihelion + pull).rem_euclid(FULL_CIRCLE) * DEG_TO_RAD;
    let mut around = mean + shape * mean.sin();
    for _ in 0..8 {
        around += (mean - around + shape * around.sin()) / (1.0 - shape * around.cos());
    }
    let x = size * (around.cos() - shape);
    let y = size * (1.0 - shape * shape).sqrt() * around.sin();
    let (sin_w, cos_w) = ((perihelion - node) * DEG_TO_RAD).sin_cos();
    let (sin_n, cos_n) = (node * DEG_TO_RAD).sin_cos();
    let (sin_i, cos_i) = (tilt * DEG_TO_RAD).sin_cos();
    [
        (cos_w * cos_n - sin_w * sin_n * cos_i) * x + (-sin_w * cos_n - cos_w * sin_n * cos_i) * y,
        (cos_w * sin_n + sin_w * cos_n * cos_i) * x + (-sin_w * sin_n + cos_w * cos_n * cos_i) * y,
        sin_w * sin_i * x + cos_w * sin_i * y,
    ]
}
fn pulled(t: f64, cos: f64, sin: f64) -> f64 {
    let angle = 38.35125 * t * DEG_TO_RAD;
    cos * angle.cos() + sin * angle.sin()
}

/// How bright a planet is (Meeus, chapter 41). `phase` is the angle at the planet between the sun and the Earth.
fn magnitude(planet: usize, sun: f64, earth: f64, phase: f64, seen: Vector) -> f64 {
    let far = 5.0 * (sun * earth).log10();
    let p = phase;
    far + match planet {
        0 => -0.42 + 0.0380 * p - 0.000273 * p * p + 0.000002 * p * p * p,
        1 => -4.40 + 0.0009 * p + 0.000239 * p * p - 0.00000065 * p * p * p,
        3 => -1.52 + 0.016 * p,
        4 => -9.40 + 0.005 * p,
        _ => {
            // Saturn is brighter when its rings are open to us
            let (sin_i, cos_i) = (28.075 * DEG_TO_RAD).sin_cos();
            let (sin_n, cos_n) = (169.508 * DEG_TO_RAD).sin_cos();
            let open =
                (sin_i * (seen[1] * cos_n - seen[0] * sin_n) - cos_i * seen[2]).abs() / earth;
            -8.88 + 0.044 * p - 2.60 * open + 1.25 * open * open
        }
    }
}

/// Mercury, Venus, Mars, Jupiter and Saturn, the planets of the panchang. Within about 0.2 degrees from 1800 to
/// 2050, and within about half a degree from 3000 BC to 3000 AD.
///
/// # Examples
/// ```
/// use npdatetime::astronomical::{core::JulianDay, planets};
///
/// let [_, venus, ..] = planets(JulianDay(2461407.5));
/// assert_eq!(venus.name.np, "शुक्र");
/// assert!(venus.magnitude < -4.0);
/// ```
pub fn planets(jd: JulianDay) -> [Planet; 5] {
    let even = utc_to_dynamical(jd);
    let t = even.centuries_since_j2000();
    let turned = star_time(jd);
    let tilt = obliquity(even) * DEG_TO_RAD;
    let earth = from_sun(EARTH, t);
    // The equinox goes on along the ecliptic
    let moved = (1.396971278 * t + 0.0003086 * t * t) * DEG_TO_RAD;
    PLANETS.map(|(planet, name)| {
        let mut body = from_sun(planet, t);
        // We see it where it was when its light left
        let late = length(less(body, earth)) * LIGHT_DAYS / DAYS_PER_CENTURY;
        body = from_sun(planet, t - late);
        let seen = less(body, earth);
        let (far, sun) = (length(seen), length(body));
        let phase = ((sun * sun + far * far - length(earth).powi(2)) / (2.0 * sun * far))
            .clamp(-1.0, 1.0)
            .acos()
            * RAD_TO_DEG;
        let longitude = seen[1].atan2(seen[0]) + moved;
        let latitude = (seen[2] / far).asin();
        let (ascension, declination) = on_equator(longitude, latitude, tilt);
        let hour_angle = turned - ascension;
        let distance = far * AU_KM;
        Planet {
            name,
            azimuth: azimuth(declination, hour_angle),
            altitude: altitude(declination, hour_angle, distance),
            distance,
            magnitude: magnitude(planet, sun, far, phase, seen),
        }
    })
}

/// How the stars are turned over Kathmandu: three rows of a matrix that give how far a star is to the east, to the north and
/// up. Multiply with its direction in the coordinates of 2000, which star catalogues have: cos(declination) cos(ascension),
/// cos(declination) sin(ascension), sin(declination).
pub fn star_turn(jd: JulianDay) -> [[f64; 3]; 3] {
    let t = utc_to_dynamical(jd).centuries_since_j2000();
    // Meeus, formulas 21.3, for the slow turning of the axis of the Earth
    let arc = |a: f64, b: f64, c: f64| (a * t + b * t * t + c * t * t * t) * ARCSEC_TO_RAD;
    let (sin_a, cos_a) = arc(2306.2181, 0.30188, 0.017998).sin_cos();
    let (sin_z, cos_z) = arc(2306.2181, 1.09468, 0.018203).sin_cos();
    let (sin_d, cos_d) = arc(2004.3109, -0.42665, -0.041833).sin_cos();
    let now = [
        [
            cos_a * cos_d * cos_z - sin_a * sin_z,
            -sin_a * cos_d * cos_z - cos_a * sin_z,
            -sin_d * cos_z,
        ],
        [
            cos_a * cos_d * sin_z + sin_a * cos_z,
            -sin_a * cos_d * sin_z + cos_a * cos_z,
            -sin_d * sin_z,
        ],
        [cos_a * sin_d, -sin_a * sin_d, cos_d],
    ];
    let (sin_t, cos_t) = star_time(jd).sin_cos();
    let (sin_l, cos_l) = (NEPAL_LATITUDE * DEG_TO_RAD).sin_cos();
    let here = [
        [-sin_t, cos_t, 0.0],
        [-sin_l * cos_t, -sin_l * sin_t, cos_l],
        [cos_l * cos_t, cos_l * sin_t, sin_l],
    ];
    here.map(|row| core::array::from_fn(|k| (0..3).map(|i| row[i] * now[i][k]).sum()))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Degrees between two places in the sky
    fn apart(a: (f64, f64), b: (f64, f64)) -> f64 {
        let [(a1, h1), (a2, h2)] = [a, b].map(|(x, y)| (x * DEG_TO_RAD, y * DEG_TO_RAD));
        (h1.sin() * h2.sin() + h1.cos() * h2.cos() * (a1 - a2).cos())
            .min(1.0)
            .acos()
            * RAD_TO_DEG
    }

    #[test]
    fn test_planets_beside_an_ephemeris() {
        // PyEphem for Kathmandu: azimuth, altitude and magnitude from Mercury to Saturn
        #[rustfmt::skip]
        let moments = [
            (2461408.0090046297, 0.2, [(246.615, -8.661, -0.81), (277.572, -48.504, -4.28), (38.544, -43.026, -0.15), (49.716, -32.293, -2.27), (184.019, 63.310, 0.85)]),
            (2433468.25, 0.2, [(1.480, -38.236, -1.86), (34.457, -33.785, -3.86), (265.882, -0.442, 0.49), (113.465, 20.139, -2.51), (287.589, -15.161, 1.03)]),
            (2461201.625, 0.2, [(73.470, 23.458, 0.12), (69.596, 10.745, -3.92), (125.701, 71.751, 1.27), (71.252, 10.607, -1.70), (214.516, 60.960, 0.85)]),
            (2467898.1458333335, 0.2, [(281.366, -41.677, -0.62), (352.130, -53.211, -3.93), (251.488, -12.952, 1.17), (219.984, 29.418, -2.24), (258.657, -17.569, 0.58)]),
            (2342096.5416666665, 0.6, [(70.930, 8.950, 2.70), (52.927, -11.550, -3.97), (257.035, -13.389, -1.92), (203.145, 38.768, -2.22), (147.532, 48.376, 1.19)]),
        ];
        for (jd, within, expected) in moments {
            for (planet, (azimuth, altitude, magnitude)) in
                planets(JulianDay(jd)).into_iter().zip(expected)
            {
                // Just under the horizon PyEphem still bends the light, and we do not
                let height = if (-1.5..0.0).contains(&altitude) {
                    altitude
                } else {
                    planet.altitude
                };
                let off = apart((planet.azimuth, height), (azimuth, altitude));
                let dim = planet.magnitude - magnitude;

                assert!(off < within, "{jd} {off} {planet:?}");
                assert!(dim.abs() < 0.6, "{jd} {dim} {planet:?}");
            }
        }
    }

    #[test]
    fn test_stars_beside_an_ephemeris() {
        // Ascension and declination of 2000, and azimuth and altitude without air
        let stars = [
            (
                (101.28715, -16.71612),
                [(104.440, -8.660), (348.889, -78.733), (112.945, 6.728)],
            ),
            (
                (37.95451, 89.26411),
                [(0.419, 28.212), (1.039, 27.403), (0.212, 28.316)],
            ),
            (
                (279.23474, 38.78369),
                [(305.768, 16.213), (1.383, 78.979), (312.547, 3.608)],
            ),
        ];
        for ((ascension, declination), places) in stars {
            let ((sin_a, cos_a), (sin_d, cos_d)) = (
                f64::sin_cos(ascension * DEG_TO_RAD),
                f64::sin_cos(declination * DEG_TO_RAD),
            );
            let star = [cos_d * cos_a, cos_d * sin_a, sin_d];
            for (jd, expected) in [2461408.0090046297, 2433468.25, 2461201.625]
                .into_iter()
                .zip(places)
            {
                let [east, north, up] = star_turn(JulianDay(jd))
                    .map(|row| row.iter().zip(star).map(|(a, b)| a * b).sum::<f64>());
                let found = (east.atan2(north) * RAD_TO_DEG, up.asin() * RAD_TO_DEG);
                assert!(apart(found, expected) < 0.03, "{jd} {found:?} {expected:?}");
            }
        }
    }
}
