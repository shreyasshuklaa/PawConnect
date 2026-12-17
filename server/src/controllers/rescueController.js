const { isObjectIdOrHexString } = require("mongoose");
const Report = require("../models/RescueReport");
const Organization = require("../models/Organization");

const sharp = require("sharp");
const { radiusKm, extendedKm, nearby, pointOf, distanceKm } = require("../utils/rescueGeo");

async function readPhoto(photo) {
  const prefix = "data:image/jpeg;base64,";
  if (typeof photo !== "string" || !photo.startsWith(prefix)) return null;
  const bytes = Buffer.from(photo.slice(prefix.length), "base64");
  if (bytes.length < 100 || bytes.length > 650000 || bytes.readUInt16BE(0) !== 0xffd8) return null;
  try {
    return await sharp(bytes, { limitInputPixels: 2000000, failOn: "warning" })
      .rotate().jpeg({ quality: 84 }).toBuffer();
  } catch {
    return null;
  }
}

const submissions = new Map();
setInterval(() => submissions.clear(), 10 * 60 * 1000).unref();

function limitReports(req, res, next) {
  const count = submissions.get(req.ip) || 0;
  if (count >= 10) return res.status(429).json({ message: "Too many reports. Please try again later." });
  submissions.set(req.ip, count + 1);
  next();
}

function captureLocation(body) {
  if (!body || !pointOf(body) || !Number.isFinite(body.accuracy) || body.accuracy < 0 ||
      typeof body.capturedAt !== "string") return null;
  const capturedAt = new Date(body.capturedAt);
  if (!Number.isFinite(capturedAt.getTime())) return null;
  return { latitude: body.latitude, longitude: body.longitude, accuracy: body.accuracy, capturedAt };
}

async function findShelters(point) {
  const rows = await Organization.find({
    verificationStatus: "approved", rescuePoint: nearby(point, extendedKm),
  }).select("name rescuePoint").lean();
  const sorted = rows.map(row => ({
    id: String(row._id), name: row.name, distance: distanceKm(point, row.rescuePoint),
  })).sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
  const automatic = sorted.length > 0 && sorted[0].distance <= radiusKm + 1e-9;
  const shelters = (automatic ? sorted.slice(0, 1) : sorted).map(s => ({
    ...s, distance: Number(s.distance.toFixed(2)),
  }));
  return { automatic, shelters, radiusKm, extendedKm };
}

async function lookup(req, res) {
  const point = pointOf(req.body || {});
  if (!point) return res.status(400).json({ message: "A valid capture location is required." });
  res.set("Cache-Control", "no-store").json(await findShelters(point));
}

async function submit(req, res) {
  const { description, landmark = "", latitude, longitude, accuracy, photo } = req.body || {};
  if (typeof description !== "string" || !description.trim() || description.length > 1000 ||
      typeof landmark !== "string" || landmark.length > 240) {
    return res.status(400).json({ message: "Please describe the animal and injury." });
  }
  const point = pointOf({ latitude, longitude });
  const location = captureLocation(req.body);
  if (!location) {
    return res.status(400).json({ message: "Take a live photo with location enabled to notify nearby shelters." });
  }
  const bytes = await readPhoto(photo);
  if (!bytes) return res.status(400).json({ message: "Choose a valid photo and try again." });
  // Recheck coverage after the preview. Never silently substitute a different recipient.
  const { automatic, shelters } = await findShelters(point);
  if (!shelters.length) {
    return res.status(409).json({ message: "No approved shelter within 100 km. Nothing was sent." });
  }
  const ids = req.body.shelterIds;
  if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== "string")) {
    return res.status(400).json({ message: "Choose at least one eligible shelter." });
  }
  const selected = new Set(ids);
  const recipients = shelters.filter(s => selected.has(s.id));
  if (recipients.length !== ids.length || req.body.automatic !== automatic) {
    return res.status(409).json({ message: "Shelter availability changed. Review the updated list before sending." });
  }
  const notified = recipients.map(s => s.id);
  const report = await Report.create({
    deliveryRadius: automatic ? radiusKm : extendedKm,
    description: description.trim(), landmark: landmark.trim(), photo: bytes,
    latitude, longitude, accuracy, capturedAt: location.capturedAt, point, notified,
  });
  res.status(201).json({ id: report._id, recipients: notified.length, shelters: recipients });
}

async function checkAccess(req, res, next) {
  res.set("Cache-Control", "private, no-store");
  if (req.user.role === "admin") return next();
  const shelter = await Organization.findOne({
    owner: req.user.userId, verificationStatus: "approved",
  }).select("_id rescuePoint");
  if (!shelter) return res.status(403).json({ message: "Shelter approval is required to view rescue reports." });
  req.shelter = shelter._id;
  req.point = shelter.rescuePoint;
  next();
}

async function saveLocation(req, res) {
  const point = pointOf(req.body || {});
  if (!point) return res.status(400).json({ message: "Enter valid shelter coordinates." });
  const result = await Organization.updateOne(
    { _id: req.shelter, verificationStatus: "approved" }, { $set: { rescuePoint: point } }
  );
  if (!result.matchedCount) return res.sendStatus(403);
  // Give existing GPS reports a spatial index entry. Never guess a pin from an address.
  await Report.updateMany({
    status: "open", point: null, latitude: { $gte: -90, $lte: 90 }, longitude: { $gte: -180, $lte: 180 },
  }, [{ $set: { point: ["$longitude", "$latitude"] } }], { updatePipeline: true, timestamps: false });
  // Only legacy broadcasts can receive new recipients when a shelter sets its base.
  await Report.updateMany({ status: "open", deliveryRadius: null, point: nearby(point) },
    { $addToSet: { notified: req.shelter } }, { timestamps: false });
  res.json({ message: "Shelter location saved", radiusKm });
}

// Match the current base as well as the original delivery record after a shelter moves.
function openFor(id, point) {
  if (!point) return { _id: { $in: [] } };
  return {
    status: "open", notified: id,
    $or: [
      { deliveryRadius: extendedKm, point: nearby(point, extendedKm) },
      { deliveryRadius: { $ne: extendedKm }, point: nearby(point) },
    ],
  };
}

async function notifications(req, res) {
  const admin = req.user.role === "admin";
  const model = admin ? Organization : Report;
  const filter = admin ? { verificationStatus: "pending" } : openFor(req.shelter, req.point);
  const [count, latest] = await Promise.all([
    model.countDocuments(filter),
    model.findOne(filter).sort({ createdAt: -1 }).select("_id"),
  ]);
  res.json({ count, latest: latest?._id || null });
}

function filtersFor(id, point) {
  // Each request counts once per shelter, including a released and reaccepted case.
  const accepted = { $or: [{ acceptedBy: id }, { shelter: id }] };
  return {
    open: openFor(id, point),
    received: { $or: [{ notified: id }, ...accepted.$or] },
    accepted,
    assigned: { shelter: id, status: { $in: ["assigned", "rescued"] }, confirmedAt: null },
    rescued: { shelter: id, status: "rescued", confirmedAt: { $ne: null } },
  };
}

async function list(req, res) {
  const admin = req.user.role === "admin";
  let id = req.shelter;
  let point = req.point;
  if (admin) {
    if (!isObjectIdOrHexString(req.params.shelterId)) return res.sendStatus(400);
    const shelter = await Organization.findById(req.params.shelterId).select("_id rescuePoint");
    if (!shelter) return res.sendStatus(404);
    id = shelter._id;
    point = shelter.rescuePoint;
  }
  const status = req.query.status || "open";
  const filters = filtersFor(id, point);
  if (typeof status !== "string" || !Object.hasOwn(filters, status)) {
    return res.status(400).json({ message: "Unknown rescue status." });
  }
  const page = Math.max(1, Math.min(10000, parseInt(req.query.page, 10) || 1));
  const [reports, totals] = await Promise.all([
    Report.find(filters[status]).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * 12).limit(13)
      .select("-notified").lean(),
    Promise.all(Object.entries(filters).map(async ([key, filter]) => [key, await Report.countDocuments(filter)])),
  ]);
  const items = reports.slice(0, 12).map(report => {
    const own = String(report.shelter) === String(id);
    const accepted = own || report.acceptedBy?.some(value => String(value) === String(id));
    const distance = point && pointOf(report) ? Number(distanceKm(point, pointOf(report)).toFixed(2)) : null;
    const state = own ? (report.confirmedAt ? "rescued" : "assigned")
      : accepted ? "released" : "received";
    // Historical totals must not grant access to a report handled by another team.
    if (!own && status !== "open") {
      return { _id: report._id, createdAt: report.createdAt, status: state, historyOnly: true };
    }
    delete report.acceptedBy;
    delete report.shelter;
    return { ...report, status: own ? state : "open", distance };
  });
  res.json({ reports: items, more: reports.length > 12, counts: Object.fromEntries(totals),
    radiusKm, location: point ? { longitude: point[0], latitude: point[1] } : null });
}

async function photo(req, res) {
  if (!isObjectIdOrHexString(req.params.id)) return res.sendStatus(400);
  const proof = req.path.endsWith("/confirmation");
  const filter = { _id: req.params.id };
  if (proof) filter.confirmedAt = { $ne: null };
  if (req.user.role === "admin") {
    // Admin photos are scoped to the assigned shelter's profile.
    if (!isObjectIdOrHexString(req.query.shelter)) return res.sendStatus(403);
    filter.shelter = req.query.shelter;
  } else {
    filter.$or = [{ shelter: req.shelter }, openFor(req.shelter, req.point)];
  }
  const field = proof ? "confirmationPhoto" : "photo";
  const report = await Report.findOne(filter).select(field);
  if (!report?.[field]) return res.sendStatus(404);
  res.set("X-Content-Type-Options", "nosniff").type("image/jpeg").send(report[field]);
}

async function update(req, res) {
  const { id, action } = req.params;
  if (!isObjectIdOrHexString(id) || !["accept", "release", "complete"].includes(action)) {
    return res.status(400).json({ message: "Invalid rescue action." });
  }
  const filters = filtersFor(req.shelter, req.point);
  const filter = { ...(action === "accept" ? filters.open : filters.assigned) };
  if (action === "accept" && !req.point) return res.status(400).json({ message: "Set your shelter location first." });
  const update = { $addToSet: { acceptedBy: req.shelter, notified: req.shelter } };
  if (action === "accept") {
    update.$set = { status: "assigned", shelter: req.shelter, acceptedAt: new Date() };
  } else if (action === "release") {
    filter.status = "assigned";
    update.$set = { status: "open" };
    update.$unset = { shelter: 1, acceptedAt: 1 };
  } else {
    const confirmationLocation = captureLocation(req.body);
    if (!confirmationLocation) {
      return res.status(400).json({ message: "Rescue confirmation requires a live photo with location and time." });
    }
    const confirmationPhoto = await readPhoto(req.body?.photo);
    const note = req.body?.note ?? "";
    if (!confirmationPhoto || typeof note !== "string" || note.length > 500) {
      return res.status(400).json({ message: "Upload a valid rescue confirmation photo and limit notes to 500 characters." });
    }
    const original = await Report.findOne({ _id: id, ...filter }).select("photo");
    if (original?.photo?.equals(confirmationPhoto)) {
      return res.status(400).json({ message: "Use a new photo of the rescue, not the original report photo." });
    }
    const now = new Date();
    update.$set = { status: "rescued", rescuedAt: now, confirmedAt: now, confirmationPhoto,
      confirmationLocation, confirmationNote: note.trim() };
  }
  const result = await Report.updateOne({ _id: id, ...filter }, update);
  if (!result.modifiedCount) return res.status(409).json({ message: "This request has already changed or is outside your area." });
  res.json({ message: { accept: "Request accepted · Rescue pending", release: "Returned to nearby shelters", complete: "Rescue successful" }[action] });
}

module.exports = { limitReports, lookup, submit, checkAccess, notifications, list, photo, update, saveLocation };
