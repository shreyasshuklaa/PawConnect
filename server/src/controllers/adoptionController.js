const AdoptionApplication = require("../models/AdoptionApplication");
const Animal = require("../models/Animal");
const Organization = require("../models/Organization");
const User = require("../models/User");

const { sendEmail } = require("../utils/sendEmail");

const {
  adoptionApprovalTemplate,
} = require("../utils/emailTemplates");


// ================= CREATE ADOPTION APPLICATION =================

const createAdoptionApplication = async (req, res) => {
  try {
    const { animal, message } = req.body;

    // Required fields
    if (!animal || !message) {
      return res.status(400).json({
        message: "Animal and message are required",
      });
    }

    // Find animal
    const animalData = await Animal.findById(animal);

    if (!animalData) {
      return res.status(404).json({
        message: "Animal not found",
      });
    }

    // Check availability
    if (animalData.adoptionStatus !== "available") {
      return res.status(400).json({
        message: "This animal is not available for adoption",
      });
    }

    // Prevent duplicate pending application
    const existingApplication =
      await AdoptionApplication.findOne({
        applicant: req.user.userId,
        animal: animal,
        status: "pending",
      });

    if (existingApplication) {
      return res.status(409).json({
        message:
          "You already have a pending application for this animal",
      });
    }

    // Create application
    const application = await AdoptionApplication.create({
      applicant: req.user.userId,
      animal: animalData._id,
      organization: animalData.organization,
      message,
      status: "pending",
    });

    res.status(201).json({
      message: "Adoption application submitted successfully",
      application,
    });

  } catch (error) {

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });

  }
};


// ================= GET ORGANIZATION APPLICATIONS =================

const getOrganizationApplications = async (req, res) => {
  try {

    const organization = await Organization.findOne({
      owner: req.user.userId,
    });

    if (!organization) {
      return res.status(404).json({
        message: "Organization not found",
      });
    }

    const applications = await AdoptionApplication.find({
      organization: organization._id,
    })
      .populate("applicant", "name email")
      .populate("animal", "name species breed age gender")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Adoption applications fetched successfully",
      count: applications.length,
      applications,
    });

  } catch (error) {

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });

  }
};


// ================= APPROVE ADOPTION APPLICATION =================

const approveAdoptionApplication = async (req, res) => {
  try {

    const application = await AdoptionApplication.findById(
      req.params.id
    );

    if (!application) {
      return res.status(404).json({
        message: "Adoption application not found",
      });
    }

    // Find shelter organization
    const organization = await Organization.findOne({
      _id: application.organization,
      owner: req.user.userId,
    });

    if (!organization) {
      return res.status(403).json({
        message: "You can only manage your own applications",
      });
    }

    // Check application status
    if (application.status !== "pending") {
      return res.status(400).json({
        message: "Only pending applications can be approved",
      });
    }

    // Find animal
    const animal = await Animal.findById(application.animal);

    if (!animal) {
      return res.status(404).json({
        message: "Animal not found",
      });
    }

    // Approve application with duplicate approval protection
    const approvedApplication =
      await AdoptionApplication.findOneAndUpdate(
        {
          _id: application._id,
          status: "pending",
        },
        {
          $set: {
            status: "approved",
            reviewedAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

    if (!approvedApplication) {
      return res.status(409).json({
        message: "This application has already been processed",
      });
    }

    // Existing adoption workflow
    animal.adoptionStatus = "adopted";

    await animal.save();


    // ================= AUTOMATIC APPROVAL EMAIL =================

    let emailStatus = "not_sent";

    try {

      // Prevent duplicate email sending
      const emailApplication =
        await AdoptionApplication.findOneAndUpdate(
          {
            _id: approvedApplication._id,

            approvalEmailStatus: {
              $nin: ["sending", "sent"],
            },
          },
          {
            $set: {
              approvalEmailStatus: "sending",
              approvalEmailError: "",
            },
          },
          {
            new: true,
          }
        );

      if (emailApplication) {

        // Find adopter's registered name and email
        const adopter = await User.findById(
          approvedApplication.applicant
        ).select("name email");

        if (!adopter || !adopter.email) {
          throw new Error("Adopter email address not found");
        }

        // Generate professional email template
        const emailContent = adoptionApprovalTemplate({
          adopter,
          animal,
          organization,
          application: approvedApplication,
        });

        // Send email to adopter
        await sendEmail({
          to: adopter.email,
          subject: emailContent.subject,
          html: emailContent.html,
          text: emailContent.text,
        });

        // Update email notification status
        await AdoptionApplication.findByIdAndUpdate(
          approvedApplication._id,
          {
            $set: {
              approvalEmailStatus: "sent",
              approvalEmailSentAt: new Date(),
              approvalEmailError: "",
            },
          }
        );

        emailStatus = "sent";

        console.log(
          "PawConnect adoption approval email sent successfully"
        );

      } else {

        const existingEmailStatus =
          await AdoptionApplication.findById(
            approvedApplication._id
          ).select("approvalEmailStatus");

        emailStatus =
          existingEmailStatus?.approvalEmailStatus ||
          "not_sent";

      }

    } catch (emailError) {

      emailStatus = "failed";

      console.error(
        "PawConnect approval email failed:",
        emailError.message
      );

      // Email failure must not cancel adoption approval
      try {

        await AdoptionApplication.findByIdAndUpdate(
          approvedApplication._id,
          {
            $set: {
              approvalEmailStatus: "failed",
              approvalEmailError:
                "Approval email processing failed",
            },
          }
        );

      } catch (trackingError) {

        console.error(
          "Unable to update email notification status:",
          trackingError.message
        );

      }

    }

    // Fetch latest application details
    const updatedApplication =
      await AdoptionApplication.findById(
        approvedApplication._id
      );

    // Successful approval response
    res.status(200).json({
      message: "Adoption application approved successfully",

      application:
        updatedApplication || approvedApplication,

      animal,

      emailNotification: {
        status: emailStatus,
      },
    });

  } catch (error) {

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });

  }
};


// ================= REJECT ADOPTION APPLICATION =================

const rejectAdoptionApplication = async (req, res) => {
  try {

    const application = await AdoptionApplication.findById(
      req.params.id
    );

    if (!application) {
      return res.status(404).json({
        message: "Adoption application not found",
      });
    }

    // Find shelter organization
    const organization = await Organization.findOne({
      _id: application.organization,
      owner: req.user.userId,
    });

    if (!organization) {
      return res.status(403).json({
        message: "You can only manage your own applications",
      });
    }

    // Check application status
    if (application.status !== "pending") {
      return res.status(400).json({
        message: "Only pending applications can be rejected",
      });
    }

    // Update application
    const rejectedApplication =
      await AdoptionApplication.findOneAndUpdate(
        {
          _id: application._id,
          status: "pending",
        },
        {
          $set: {
            status: "rejected",
            reviewedAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

    if (!rejectedApplication) {
      return res.status(409).json({
        message: "This application has already been processed",
      });
    }

    res.status(200).json({
      message: "Adoption application rejected successfully",
      application: rejectedApplication,
    });

  } catch (error) {

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });

  }
};


// ================= GET MY APPLICATIONS =================

const getMyApplications = async (req, res) => {
  try {

    const applications = await AdoptionApplication.find({
      applicant: req.user.userId,
    })
      .populate("animal", "name species breed age gender")
      .populate("organization", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Your adoption applications fetched successfully",
      count: applications.length,
      applications,
    });

  } catch (error) {

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });

  }
};


// ================= EXPORT CONTROLLERS =================

module.exports = {
  createAdoptionApplication,
  getOrganizationApplications,
  approveAdoptionApplication,
  rejectAdoptionApplication,
  getMyApplications,
};