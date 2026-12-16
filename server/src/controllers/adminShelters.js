const Organization = require("../models/Organization");
const Animal = require("../models/Animal");
const Application = require("../models/AdoptionApplication");
const { isObjectIdOrHexString } = require("mongoose");

async function directory(req, res) {
  const [shelters, groups] = await Promise.all([
    Organization.find().select("-owner -__v").sort({ createdAt: -1 }).lean(),
    Animal.aggregate([
      { $group: {
        _id: { shelter: "$organization", status: "$adoptionStatus" },
        total: { $sum: 1 },
      } },
    ]),
  ]);
  const counts = new Map();
  for (const { _id, total } of groups) {
    const key = String(_id.shelter);
    if (!counts.has(key)) counts.set(key, {});
    counts.get(key)[_id.status] = total;
  }
  res.set("Cache-Control", "no-store").json({
    shelters: shelters.map(s => ({ ...s, counts: counts.get(String(s._id)) || {} })),
  });
}

async function profile(req, res) {
  const { id } = req.params;
  if (!isObjectIdOrHexString(id)) return res.status(400).json({ message: "Invalid shelter ID" });
  const shelter = await Organization.findById(id).select("-owner -__v").lean();
  if (!shelter) return res.status(404).json({ message: "Shelter not found" });

  const animals = await Animal.find({ organization: id }).sort({ createdAt: -1 }).lean();
  const adopted = animals.filter(a => a.adoptionStatus === "adopted");
  const approvals = adopted.length ? await Application.find({
    organization: id, animal: { $in: adopted.map(a => a._id) }, status: "approved",
  }).select("animal applicant reviewedAt message").sort({ reviewedAt: -1 })
    .populate("applicant", "name email -_id").lean() : [];

  const byAnimal = new Map();
  for (const approval of approvals) {
    const key = String(approval.animal);
    if (!byAnimal.has(key)) byAnimal.set(key, []);
    byAnimal.get(key).push(approval);
  }
  res.set("Cache-Control", "no-store").json({
    shelter,
    animals: animals.map(a => ({ ...a, approvals: byAnimal.get(String(a._id)) || [] })),
  });
}

module.exports = { directory, profile };
