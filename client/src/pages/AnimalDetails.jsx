import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import SavePet from "../components/SavePet";
import BackButton from "../components/BackButton";
import "./AnimalDetails.css";

function AnimalDetails() {
  const { id } = useParams();

  const [animal, setAnimal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedImage, setSelectedImage] = useState(0);
  const [failedImages, setFailedImages] = useState([]);

  // Fetch animal details
  useEffect(() => {
    const controller = new AbortController();

    const fetchAnimal = async () => {
      try {
        setLoading(true);
        setError("");
        setAnimal(null);
        setSelectedImage(0);
        setFailedImages([]);

        const response = await fetch(
          `http://localhost:5000/api/animals/${id}`,
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Animal not found");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setAnimal(data.animal);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setError("Unable to load pet details.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAnimal();

    return () => controller.abort();
  }, [id]);

  // Available pet images
  const images = Array.isArray(animal?.images)
    ? [...new Set(
        animal.images.filter(
          (image) =>
            typeof image === "string" &&
            image.trim() !== "" &&
            !failedImages.includes(image)
        )
      )]
    : [];

  const currentIndex =
    selectedImage < images.length ? selectedImage : 0;

  const currentImage = images[currentIndex];

  // Handle broken images
  const handleImageError = (image) => {
    setFailedImages((previous) =>
      previous.includes(image)
        ? previous
        : [...previous, image]
    );
  };

  // Previous image
  const handlePreviousImage = () => {
    if (images.length > 1) {
      setSelectedImage(
        (currentIndex - 1 + images.length) % images.length
      );
    }
  };

  // Next image
  const handleNextImage = () => {
    if (images.length > 1) {
      setSelectedImage(
        (currentIndex + 1) % images.length
      );
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="animal-details-page">
        <Navbar />

        <main className="animal-details">
          <BackButton fallback="/animals" />

          <p className="details-message">
            Loading pet details...
          </p>
        </main>
      </div>
    );
  }

  // Error state
  if (error || !animal) {
    return (
      <div className="animal-details-page">
        <Navbar />

        <main className="animal-details">
          <BackButton fallback="/animals" />

          <div className="details-message">
            <h2>Pet Not Found</h2>

            <p>
              {error || "This pet could not be found."}
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="animal-details-page">
      <Navbar />

      <main className="animal-details">
        <BackButton fallback="/animals" />

        <div className="details-container">

          {/* PET IMAGE GALLERY */}

          <div className="details-gallery">

            <div className="details-image">

              {currentImage ? (
                <img
                  key={currentImage}
                  src={currentImage}
                  alt={`${animal.name} - Photo ${currentIndex + 1}`}
                  onError={() =>
                    handleImageError(currentImage)
                  }
                />
              ) : (
                <div className="details-image-placeholder">
                  <span>
                    {animal.species === "dog"
                      ? "🐶"
                      : animal.species === "cat"
                      ? "🐱"
                      : "🐾"}
                  </span>

                  <p>No photo available</p>
                </div>
              )}

              {/* IMAGE NAVIGATION */}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-arrow gallery-prev"
                    onClick={handlePreviousImage}
                    aria-label="Previous image"
                  >
                    ‹
                  </button>

                  <button
                    type="button"
                    className="gallery-arrow gallery-next"
                    onClick={handleNextImage}
                    aria-label="Next image"
                  >
                    ›
                  </button>

                  <span className="gallery-image-count">
                    {currentIndex + 1} / {images.length}
                  </span>
                </>
              )}

            </div>

            {/* IMAGE THUMBNAILS */}

            {images.length > 1 && (
              <div className="details-thumbnails">

                {images.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    className={`details-thumbnail ${
                      currentIndex === index
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      setSelectedImage(index)
                    }
                    aria-label={`View photo ${index + 1}`}
                    aria-pressed={currentIndex === index}
                  >
                    <img
                      src={image}
                      alt={`${animal.name} thumbnail ${index + 1}`}
                      loading="lazy"
                      onError={() =>
                        handleImageError(image)
                      }
                    />
                  </button>
                ))}

              </div>
            )}

          </div>

          {/* PET INFORMATION */}

          <div className="details-content">
            <SavePet id={animal._id} name={animal.name} />

            <span className="details-status">
              {animal.adoptionStatus}
            </span>

            <h1>{animal.name}</h1>

            <p className="details-location">
              📍 {animal.location || "Location not available"}
            </p>

            <div className="details-info">

              <div>
                <span>Species</span>
                <strong>{animal.species}</strong>
              </div>

              <div>
                <span>Breed</span>
                <strong>
                  {animal.breed || "Not specified"}
                </strong>
              </div>

              <div>
                <span>Age</span>
                <strong>
                  {animal.age}{" "}
                  {Number(animal.age) === 1
                    ? "year"
                    : "years"}
                </strong>
              </div>

              <div>
                <span>Gender</span>
                <strong>{animal.gender}</strong>
              </div>

            </div>

            {/* PET DESCRIPTION */}

            <div className="details-description">

              <h2>About {animal.name}</h2>

              <p>
                {animal.description ||
                  "No description available for this pet."}
              </p>

            </div>

            {/* ADOPTION BUTTON */}

            <Link
              to={`/adopt/${animal._id}`}
              className="adopt-btn"
            >
              Apply for Adoption →
            </Link>

          </div>

        </div>
      </main>
    </div>
  );
}

export default AnimalDetails;
