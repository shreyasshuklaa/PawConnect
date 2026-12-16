import { useState } from "react";
import SavePet from "./SavePet";
import { Link } from "react-router-dom";

function PetCard({
  id,
  name,
  species,
  breed,
  age,
  gender,
  location,
  image,
  adoptionStatus = "available",
}) {
  const [failedImage, setFailedImage] = useState(null);

  const hasValidImage = image && failedImage !== image;

  const formatText = (text) => {
    if (!text) return "";

    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  return (
    <div className="pet-tile">
    <SavePet id={id} name={name} />
    <Link
      to={`/animals/${id}`}
      className="pet-card-link"
      aria-label={`View details of ${name}`}
    >
      <div className="pet-card">

        {/* PET IMAGE */}
        <div className="pet-image">

          {hasValidImage ? (
            <img
              src={image}
              alt={name}
              loading="lazy"
              decoding="async"
              onError={() => setFailedImage(image)}
            />
          ) : (
            <div className="pet-card-placeholder">
              <span>
                {species === "dog"
                  ? "🐶"
                  : species === "cat"
                  ? "🐱"
                  : "🐾"}
              </span>

              <p>No photo available</p>
            </div>
          )}

          {/* ADOPTION STATUS */}
          <span
            className={`pet-status-badge pet-status-${adoptionStatus}`}
          >
            {formatText(adoptionStatus)}
          </span>

        </div>

        {/* PET INFORMATION */}
        <div className="pet-info">

          <h3>{name}</h3>

          <p className="pet-breed">
            {breed || formatText(species)}
          </p>

          <div className="pet-card-meta">

            <span>{formatText(species)}</span>

            <span>
              {age} {Number(age) === 1 ? "year" : "years"}
            </span>

            {gender && (
              <span>{formatText(gender)}</span>
            )}

          </div>

          <p className="pet-card-location">
            📍 {location || "Location not specified"}
          </p>

          <div className="pet-card-details-btn">
            View Details →
          </div>

        </div>

      </div>
    </Link>
    </div>
  );
}

export default PetCard;
