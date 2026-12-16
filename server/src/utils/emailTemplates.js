// Escape database values before inserting into HTML
const escapeHtml = (value) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const adoptionApprovalTemplate = ({
  adopter,
  animal,
  organization,
  application,
}) => {

  const adopterName = escapeHtml(adopter.name);
  const petName = escapeHtml(animal.name);
  const species = escapeHtml(animal.species);
  const breed = escapeHtml(animal.breed || "Not specified");
  const age = escapeHtml(animal.age ?? "Not specified");
  const gender = escapeHtml(animal.gender);

  const shelterName = escapeHtml(organization.name);
  const shelterEmail = escapeHtml(organization.email);
  const shelterPhone = escapeHtml(
    organization.phone || "Not provided"
  );
  const shelterAddress = escapeHtml(
    organization.address || "Not provided"
  );

  const applicationId = escapeHtml(application._id);

  const approvalDate = new Date(
    application.reviewedAt || Date.now()
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const subject =
    `Congratulations! Your adoption application for ${animal.name} has been approved`;

  const html = `
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Adoption Approved - PawConnect</title>
</head>

<body style="
  margin:0;
  padding:20px;
  background-color:#fff7f0;
  font-family:Arial,sans-serif;
  color:#222222;
">

  <div style="
    max-width:650px;
    margin:auto;
    background:#ffffff;
    border-radius:16px;
    overflow:hidden;
    border:1px solid #eeeeee;
  ">

    <!-- HEADER -->

    <div style="
      background:#e85d04;
      padding:30px 20px;
      text-align:center;
      color:#ffffff;
    ">

      <h1 style="margin:0;font-size:32px;">
        🐾 PawConnect
      </h1>

      <p style="margin:10px 0 0;">
        Every Paw Deserves a Home
      </p>

    </div>

    <!-- MAIN CONTENT -->

    <div style="padding:30px;">

      <div style="text-align:center;font-size:48px;">
        🎉
      </div>

      <h2 style="
        text-align:center;
        color:#e85d04;
        font-size:28px;
      ">
        Congratulations!
      </h2>

      <p>Dear <strong>${adopterName}</strong>,</p>

      <p style="line-height:1.7;">
        We are delighted to inform you that your adoption
        application for <strong>${petName}</strong>
        has been approved by
        <strong>${shelterName}</strong>.
      </p>

      <p style="line-height:1.7;">
        You are one step closer to welcoming a wonderful
        companion into your life.
      </p>

      <!-- APPROVAL STATUS -->

      <div style="
        background:#eaf7ed;
        color:#27833b;
        padding:15px;
        border-radius:8px;
        text-align:center;
        font-weight:bold;
        margin:25px 0;
      ">
        ✓ Adoption Application Approved
      </div>

      <!-- PET DETAILS -->

      <h3 style="color:#e85d04;">
        🐕 Pet Details
      </h3>

      <div style="
        background:#fff7f0;
        padding:20px;
        border-radius:10px;
        line-height:1.8;
      ">

        <strong>Name:</strong> ${petName}<br>

        <strong>Species:</strong> ${species}<br>

        <strong>Breed:</strong> ${breed}<br>

        <strong>Age:</strong> ${age}<br>

        <strong>Gender:</strong> ${gender}

      </div>

      <!-- SHELTER DETAILS -->

      <h3 style="color:#e85d04;margin-top:30px;">
        🏠 Shelter Contact Details
      </h3>

      <div style="
        background:#fff7f0;
        padding:20px;
        border-radius:10px;
        line-height:1.8;
      ">

        <strong>Shelter Name:</strong> ${shelterName}<br>

        <strong>Email:</strong> ${shelterEmail}<br>

        <strong>Phone:</strong> ${shelterPhone}<br>

        <strong>Address:</strong> ${shelterAddress}

      </div>

      <!-- CONTACT BUTTON -->

      <div style="
        text-align:center;
        margin:30px 0;
      ">

        <a href="mailto:${shelterEmail}" style="
          display:inline-block;
          background:#e85d04;
          color:#ffffff;
          padding:15px 28px;
          border-radius:8px;
          text-decoration:none;
          font-weight:bold;
        ">
          Contact Shelter →
        </a>

      </div>

      <!-- NEXT STEPS -->

      <h3 style="color:#e85d04;">
        What's Next?
      </h3>

      <ol style="line-height:1.9;padding-left:22px;">

        <li>
          Contact the shelter using the details provided above.
        </li>

        <li>
          Schedule a meeting with the shelter.
        </li>

        <li>
          Complete the necessary adoption formalities.
        </li>

        <li>
          Discuss bringing your new companion home.
        </li>

      </ol>

      <!-- APPLICATION DETAILS -->

      <div style="
        border-top:1px solid #eeeeee;
        padding-top:20px;
        margin-top:25px;
        font-size:13px;
        color:#64748b;
        line-height:1.8;
        overflow-wrap:anywhere;
      ">

        <strong>Application ID:</strong>
        ${applicationId}<br>

        <strong>Approval Date:</strong>
        ${approvalDate}

      </div>

      <p style="line-height:1.7;margin-top:25px;">
        Thank you for choosing adoption and giving an animal
        a chance at a loving forever home.
      </p>

      <p>
        Warm regards,<br>
        <strong>Team PawConnect 🐾</strong>
      </p>

    </div>

    <!-- FOOTER -->

    <div style="
      background:#fff7f0;
      text-align:center;
      padding:25px 15px;
      font-size:13px;
      color:#64748b;
      line-height:1.7;
    ">

      <strong style="color:#e85d04;">
        PawConnect
      </strong>

      <br>

      Connecting Paws With People Who Care.

      <br><br>

      This is an automated email from PawConnect.

      <br>

      &copy; ${new Date().getFullYear()} PawConnect.

    </div>

  </div>

</body>
</html>
`;

  // Plain text fallback
  const text = `
Dear ${adopter.name},

Congratulations!

Your adoption application for ${animal.name}
has been approved.

PET DETAILS

Name: ${animal.name}
Species: ${animal.species}
Breed: ${animal.breed || "Not specified"}
Age: ${animal.age ?? "Not specified"}
Gender: ${animal.gender}

SHELTER CONTACT DETAILS

Shelter: ${organization.name}
Email: ${organization.email}
Phone: ${organization.phone || "Not provided"}
Address: ${organization.address || "Not provided"}

NEXT STEPS

Please contact the shelter to schedule a meeting
and complete the necessary adoption formalities.

Application ID: ${application._id}
Approval Date: ${approvalDate}

Thank you for choosing adoption.

Warm regards,
Team PawConnect
`;

  return {
    subject,
    html,
    text,
  };
};

module.exports = {
  adoptionApprovalTemplate,
};