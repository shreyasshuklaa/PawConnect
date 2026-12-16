const mongoose = require("mongoose");
const Animal = require("../models/Animal");
const Organization = require("../models/Organization");

// Validate image URLs
const validateImages = (images) => {
  return (
    Array.isArray(images) &&
    images.length <= 10 &&
    images.every((image) => {
      if (typeof image !== "string") return false;

      try {
        const url = new URL(image);
        return ["http:", "https:"].includes(url.protocol);
      } catch {
        return false;
      }
    })
  );
};

// Escape special characters in search
const escapeRegex = (value) => {
  return String(value)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ========================================
// CREATE ANIMAL
// ========================================

const createAnimal = async (req, res) => {
  try {
    const {
      name,
      species,
      breed,
      age,
      gender,
      description,
      images = [],
      location,
    } = req.body;

    const organization = await Organization.findOne({
      owner: req.user.userId,
    });

    if (!organization) {
      return res.status(404).json({
        message: "Organization not found",
      });
    }

    if (organization.verificationStatus !== "approved") {
      return res.status(403).json({
        message: "Organization is not approved yet",
      });
    }

    // Required fields validation
    if (!name || !species || age === undefined || !gender) {
      return res.status(400).json({
        message: "Name, species, age and gender are required",
      });
    }

    // Age validation
    if (
      age === null ||
      age === "" ||
      !Number.isFinite(Number(age)) ||
      Number(age) < 0
    ) {
      return res.status(400).json({
        message: "Please enter a valid animal age",
      });
    }

    // Image validation
    if (!validateImages(images)) {
      return res.status(400).json({
        message: "Provide up to 10 valid HTTP or HTTPS image URLs",
      });
    }

    const animal = await Animal.create({
      name,
      species,
      breed,
      age: Number(age),
      gender,
      description,
      images,
      location,
      organization: organization._id,
    });

    return res.status(201).json({
      message: "Animal created successfully",
      animal,
    });
  } catch (error) {
    console.error("Create animal error:", error);

    return res.status(500).json({
      message: "Failed to create animal",
    });
  }
};

// ========================================
// GET ALL ANIMALS
// ========================================

const getAnimals = async (req, res) => {
  try {
    const {
      species,
      gender,
      location,
      adoptionStatus,
      breed,
      search,
      name,
    } = req.query;

    const filter = {};

    // Shelter can only see its own animals
    if (req.user?.role === "shelter") {
      const organization = await Organization.findOne({
        owner: req.user.userId,
      });

      if (!organization) {
        return res.status(404).json({
          message: "Organization not found",
        });
      }

      filter.organization = organization._id;
    }

    // Species filter
    if (typeof species === "string" && species.trim()) {
      filter.species = species.trim();
    }

    // Gender filter
    if (typeof gender === "string" && gender.trim()) {
      filter.gender = gender.trim();
    }

    // Advanced search
    const rawSearch = search || name || location || breed;

    if (typeof rawSearch === "string" && rawSearch.trim()) {
      const searchTerm = escapeRegex(
        rawSearch.slice(0, 100)
      );

      filter.$or = [
        {
          name: {
            $regex: searchTerm,
            $options: "i",
          },
        },
        {
          breed: {
            $regex: searchTerm,
            $options: "i",
          },
        },
        {
          location: {
            $regex: searchTerm,
            $options: "i",
          },
        },
        {
          species: {
            $regex: searchTerm,
            $options: "i",
          },
        },
      ];
    }

    // Adoption status filter
    if (
      typeof adoptionStatus === "string" &&
      adoptionStatus.trim()
    ) {
      filter.adoptionStatus = adoptionStatus.trim();
    }

    // Pagination
    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const [animals, totalAnimals] = await Promise.all([
      Animal.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Animal.countDocuments(filter),
    ]);

    return res.status(200).json({
      message: "Animals fetched successfully",
      count: animals.length,
      totalAnimals,
      totalPages: Math.ceil(totalAnimals / limit),
      page,
      limit,
      animals,
    });
  } catch (error) {
    console.error("Fetch animals error:", error);

    return res.status(500).json({
      message: "Failed to fetch animals",
    });
  }
};

// ========================================
// GET ANIMAL BY ID
// ========================================

const getAnimalById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid animal ID",
      });
    }

    const animal = await Animal.findById(req.params.id);

    if (!animal) {
      return res.status(404).json({
        message: "Animal not found",
      });
    }

    return res.status(200).json({
      message: "Animal fetched successfully",
      animal,
    });
  } catch (error) {
    console.error("Fetch animal details error:", error);

    return res.status(500).json({
      message: "Failed to fetch animal details",
    });
  }
};

// ========================================
// UPDATE ANIMAL
// ========================================

const updateAnimal = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid animal ID",
      });
    }

    const animal = await Animal.findById(req.params.id);

    if (!animal) {
      return res.status(404).json({
        message: "Animal not found",
      });
    }

    // Ownership verification
    if (req.user.role !== "admin") {
      const organization = await Organization.findOne({
        _id: animal.organization,
        owner: req.user.userId,
      });

      if (!organization) {
        return res.status(403).json({
          message: "You can only update your own animals",
        });
      }
    }

    // Only permitted fields can be updated
    const allowedFields = [
      "name",
      "species",
      "breed",
      "age",
      "gender",
      "description",
      "images",
      "location",
      "adoptionStatus",
    ];

    const updateData = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    // Validate updated images
    if (
      updateData.images !== undefined &&
      !validateImages(updateData.images)
    ) {
      return res.status(400).json({
        message: "Provide up to 10 valid HTTP or HTTPS image URLs",
      });
    }

    // Validate updated age
    if (updateData.age !== undefined) {
      if (
        updateData.age === null ||
        updateData.age === "" ||
        !Number.isFinite(Number(updateData.age)) ||
        Number(updateData.age) < 0
      ) {
        return res.status(400).json({
          message: "Please enter a valid animal age",
        });
      }

      updateData.age = Number(updateData.age);
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update",
      });
    }

    const updatedAnimal = await Animal.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedAnimal) {
      return res.status(404).json({
        message: "Animal not found",
      });
    }

    return res.status(200).json({
      message: "Animal updated successfully",
      animal: updatedAnimal,
    });
  } catch (error) {
    console.error("Update animal error:", error);

    return res.status(500).json({
      message: "Failed to update animal",
    });
  }
};

// ========================================
// DELETE ANIMAL
// ========================================

const deleteAnimal = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid animal ID",
      });
    }

    const animal = await Animal.findById(req.params.id);

    if (!animal) {
      return res.status(404).json({
        message: "Animal not found",
      });
    }

    // Ownership verification
    if (req.user.role !== "admin") {
      const organization = await Organization.findOne({
        _id: animal.organization,
        owner: req.user.userId,
      });

      if (!organization) {
        return res.status(403).json({
          message: "You can only delete your own animals",
        });
      }
    }

    await Animal.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Animal deleted successfully",
    });
  } catch (error) {
    console.error("Delete animal error:", error);

    return res.status(500).json({
      message: "Failed to delete animal",
    });
  }
};

// ========================================
// GET SHELTER'S OWN ANIMALS
// ========================================

const getMyAnimals = async (req, res) => {
  try {
    const organization = await Organization.findOne({
      owner: req.user.userId,
    });

    if (!organization) {
      return res.status(404).json({
        message: "Organization not found",
      });
    }

    const animals = await Animal.find({
      organization: organization._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Your animals fetched successfully",
      count: animals.length,
      animals,
    });
  } catch (error) {
    console.error("Fetch shelter animals error:", error);

    return res.status(500).json({
      message: "Failed to fetch your animals",
    });
  }
};

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  createAnimal,
  getAnimals,
  getAnimalById,
  updateAnimal,
  deleteAnimal,
  getMyAnimals,
};