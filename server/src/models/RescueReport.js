const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  description: { type: String, required: true, maxlength: 1000 },
  landmark: { type: String, maxlength: 240 },
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
  accuracy: { type: Number, min: 0 },
  capturedAt: Date,
  confirmationLocation: {
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    accuracy: { type: Number, min: 0 },
    capturedAt: Date,
  },
  photo: { type: Buffer, required: true, select: false },
  point: { type: [Number], default: undefined, select: false },
  notified: [{ type: mongoose.Schema.Types.ObjectId, ref: "Organization" }],
  deliveryRadius: { type: Number, enum: [60, 100] },
  acceptedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "Organization" }],
  confirmationPhoto: { type: Buffer, select: false },
  confirmationNote: { type: String, maxlength: 500 },
  confirmedAt: Date,
  status: { type: String, enum: ["open", "assigned", "rescued"], default: "open" },
  shelter: { type: mongoose.Schema.Types.ObjectId, ref: "Organization" },
  acceptedAt: Date,
  rescuedAt: Date,
}, { timestamps: true });

schema.index({ status: 1, createdAt: -1 });
schema.index({ point: "2dsphere" });
schema.index({ notified: 1 });
schema.index({ acceptedBy: 1 });
schema.index({ shelter: 1, status: 1, updatedAt: -1 });
module.exports = mongoose.model("RescueReport", schema);
