"""春天里 internal roads. Width is set to 3.82 m in the lane generator.

Four perimeter junctions register the local satellite reference. The northern
court, central diagonal, southern loop and short service aisles follow the
visible paved passages, with bends adjusted to clear the model footprints.
Access points are approximate and do not imply public rights of way.
"""
from math import hypot
from shapely import LineString, Polygon, STRtree

# The through roads on the west, north, east and curved southern edge.
plot = Polygon([
    (-1218, -886), (-1179, -889), (-1051, -930), (-880, -1023),
    (-757, -818), (-818.17, -770.43), (-854.21, -745.57), (-903.81, -713.97),
    (-949.48, -694.08), (-995.48, -675.76), (-1036.7, -663.22),
    (-1079.64, -654.05), (-1128.53, -647.95), (-1201, -645)
])

# Shared vertices are identical by design. The three approach rays cross
# the through streets and are trimmed to their exact joining positions below.
_traces = [
    [(-1117.42, -829.51), (-1174.41, -831.07), (-1220.62, -829.04)],
    [(-1117.42, -829.51), (-1114.79, -799.62), (-1112.62, -772.72), (-1109.32, -759.25), (-1109.49, -742.83), (-1105.05, -698.99)],
    [(-1117.42, -829.51), (-1088.74, -845.65), (-1044.8, -864.62), (-1032.14, -853.54), (-991.31, -857.62), (-988.15, -877.5), (-987.97, -893.92), (-984.98, -897.87), (-966.28, -900.67), (-961.34, -903.11), (-935.22, -909.82)],
    [(-1112.62, -772.72), (-1094.34, -781.5), (-1059.36, -789.61)],
    [(-1109.49, -742.83), (-1000.93, -785.05)],
    [(-1105.05, -698.99), (-1055.38, -702.47), (-1021.94, -704.13), (-953.37, -728.83), (-938.44, -745.61), (-934.78, -766.48)],
    [(-953.37, -728.83), (-944.01, -684.45)],
    [(-1000.93, -785.05), (-1018.28, -817.08), (-1032.14, -853.54)],
    [(-1000.93, -785.05), (-954.45, -811.96), (-919.88, -827.05)],
    [(-991.31, -857.62), (-963.33, -854.35), (-901.73, -870.17), (-889.35, -874.09), (-877.88, -894.82)],
    [(-963.33, -854.35), (-954.45, -811.96)],
    [(-935.22, -909.82), (-921.2, -888.28), (-901.73, -870.17), (-920.56, -855.92), (-919.88, -827.05), (-931.95, -801.29), (-934.78, -766.48)],
    [(-877.88, -894.82), (-852.76, -900.04), (-821.14, -915.65), (-803.34, -925.93)],
    [(-903.49, -797.52), (-870.54, -799.68), (-867.45, -812.59), (-867.3, -827.02), (-849.11, -827.34), (-844.95, -849.2)],
    [(-844.95, -849.2), (-856.15, -858.27), (-871.18, -877.83), (-877.88, -894.82), (-886.1, -907.84), (-891.27, -929.29)],
    [(-903.49, -797.52), (-931.95, -801.29)],
    [(-891.27, -929.29), (-900.04, -936.84), (-905.88, -942.37), (-899.94, -946.3), (-876.85, -945.57), (-873.98, -938.08), (-879.43, -933.65), (-891.27, -929.29)],
]


def spring(avoid, main):
    obstacles = STRtree(avoid)
    streets = STRtree(main)
    lines = []
    for i, path in enumerate(_traces):
        q = LineString(path)
        if i in (0, 6, 12):
            hits = [q.intersection(main[k]) for k in streets.query(q, predicate='intersects')]
            if len(hits) != 1 or hits[0].geom_type != 'Point':
                raise ValueError(f'春天里入口 {i} 与外侧道路不匹配')
            x, z = path[-2]
            dx, dz = path[-1][0] - x, path[-1][1] - z
            f = .04 / hypot(dx, dz)
            q = LineString(path[:-1] + [(hits[0].x + f*dx, hits[0].y + f*dz)])
        if len(obstacles.query(q, predicate='dwithin', distance=3.25)):
            raise ValueError(f'春天里支路 {i} 净空不足，需复核新建筑轮廓')
        lines.append(q)
    return lines
