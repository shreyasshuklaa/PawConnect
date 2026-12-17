const radiusKm = 60;
const extendedKm = 100;
const earthKm = 6371.0088;

function pointOf({ latitude, longitude } = {}) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  return [longitude, latitude];
}

function nearby(point, km = radiusKm) {
  return { $geoWithin: { $centerSphere: [point, km / earthKm] } };
}

function distanceKm([x, y], [lon, lat]) {
  const rad = Math.PI / 180;
  const a = Math.sin((lat - y) * rad / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(y * rad) * Math.sin((lon - x) * rad / 2) ** 2;
  return 2 * earthKm * Math.asin(Math.sqrt(Math.min(1, a)));
}

module.exports = { radiusKm, extendedKm, pointOf, nearby, distanceKm };
