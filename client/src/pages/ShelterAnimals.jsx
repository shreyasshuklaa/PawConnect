import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import BackButton from "../components/BackButton";
import "./ShelterAnimals.css";

const initialFormData = {
  name: "",
  species: "dog",
  breed: "",
  age: "",
  gender: "male",
  description: "",
  location: "",
  imageUrl: "",
};

function ShelterAnimals() {
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [adding, setAdding] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Update photo states
  const [editingAnimalId, setEditingAnimalId] = useState(null);
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editImageError, setEditImageError] = useState(false);
  const [editImageLoaded, setEditImageLoaded] = useState(false);
  const [updatingImage, setUpdatingImage] = useState(false);
  const [updatePhotoError, setUpdatePhotoError] = useState("");

  const [formData, setFormData] = useState({
    ...initialFormData,
  });

  // Fetch shelter animals
  const fetchAnimals = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login as a shelter.");
      }

      const response = await fetch(
        "http://localhost:5000/api/animals/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch animals"
        );
      }

      setAnimals(data.animals || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnimals();
  }, []);

  // Handle add animal form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (name === "imageUrl") {
      setImageError(false);
    }
  };

  // Validate image URL
  const validateImageUrl = (imageUrl) => {
    let url;

    try {
      url = new URL(imageUrl);
    } catch {
      throw new Error("Please enter a valid image URL.");
    }

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error(
        "Only HTTP and HTTPS image URLs are allowed."
      );
    }
  };

  // Add new animal
  const handleAddAnimal = async (e) => {
    e.preventDefault();

    try {
      setAdding(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login as a shelter.");
      }

      const { imageUrl, ...animalData } = formData;

      if (imageUrl.trim()) {
        validateImageUrl(imageUrl.trim());

        if (imageError) {
          throw new Error(
            "Please provide a working image URL."
          );
        }
      }

      const response = await fetch(
        "http://localhost:5000/api/animals",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            ...animalData,
            age: Number(formData.age),

            images: imageUrl.trim()
              ? [imageUrl.trim()]
              : [],
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to add animal"
        );
      }

      setSuccess("Animal added successfully!");

      setFormData({ ...initialFormData });
      setImageError(false);

      await fetchAnimals();
    } catch (error) {
      setError(error.message);
    } finally {
      setAdding(false);
    }
  };

  // Open existing pet photo editor
  const handleEditPhoto = (animal) => {
    setEditingAnimalId(animal._id);
    setEditImageUrl(animal.images?.[0] || "");
    setEditImageError(false);
    setEditImageLoaded(false);
    setUpdatePhotoError("");
    setSuccess("");
  };

  // Cancel photo editing
  const handleCancelPhoto = () => {
    setEditingAnimalId(null);
    setEditImageUrl("");
    setEditImageError(false);
    setEditImageLoaded(false);
    setUpdatePhotoError("");
  };

  // Update existing pet photo
  const handleUpdatePhoto = async (animal) => {
    try {
      setUpdatingImage(true);
      setUpdatePhotoError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login as a shelter.");
      }

      const imageUrl = editImageUrl.trim();

      if (!imageUrl) {
        throw new Error("Please enter an image URL.");
      }

      validateImageUrl(imageUrl);

      if (editImageError || !editImageLoaded) {
        throw new Error(
          "Please provide a working image URL."
        );
      }

      // Replace primary photo and preserve additional photos
      const updatedImages = [
        imageUrl,
        ...(animal.images || []).slice(1),
      ];

      const response = await fetch(
        `http://localhost:5000/api/animals/${animal._id}`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            images: updatedImages,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update photo."
        );
      }

      setSuccess(
        `${animal.name}'s photo updated successfully!`
      );

      handleCancelPhoto();

      await fetchAnimals();
    } catch (error) {
      setUpdatePhotoError(error.message);
    } finally {
      setUpdatingImage(false);
    }
  };

  return (
    <div className="shelter-animals-page">
      <Navbar />

      <main className="shelter-animals-container">

        <BackButton fallback="/shelter/dashboard" />

        {/* Page Header */}

        <div className="shelter-animals-header">
          <span>SHELTER DASHBOARD</span>

          <h1>Manage Animals</h1>

          <p>
            Add and manage animals available for adoption.
          </p>
        </div>

        {/* Add Animal Section */}

        <section className="add-animal-section">

          <h2>Add New Animal</h2>

          <form
            onSubmit={handleAddAnimal}
            className="add-animal-form"
          >

            {/* Animal Name */}

            <div className="form-group">
              <label htmlFor="animal-name">
                Animal Name
              </label>

              <input
                id="animal-name"
                type="text"
                name="name"
                placeholder="Enter animal name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            {/* Species */}

            <div className="form-group">
              <label htmlFor="animal-species">
                Species
              </label>

              <select
                id="animal-species"
                name="species"
                value={formData.species}
                onChange={handleChange}
              >
                <option value="dog">Dog</option>
                <option value="cat">Cat</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Breed */}

            <div className="form-group">
              <label htmlFor="animal-breed">
                Breed
              </label>

              <input
                id="animal-breed"
                type="text"
                name="breed"
                placeholder="Enter breed"
                value={formData.breed}
                onChange={handleChange}
              />
            </div>

            {/* Age */}

            <div className="form-group">
              <label htmlFor="animal-age">
                Age
              </label>

              <input
                id="animal-age"
                type="number"
                name="age"
                placeholder="Enter age"
                min="0"
                value={formData.age}
                onChange={handleChange}
                required
              />
            </div>

            {/* Gender */}

            <div className="form-group">
              <label htmlFor="animal-gender">
                Gender
              </label>

              <select
                id="animal-gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            {/* Location */}

            <div className="form-group">
              <label htmlFor="animal-location">
                Location
              </label>

              <input
                id="animal-location"
                type="text"
                name="location"
                placeholder="Enter location"
                value={formData.location}
                onChange={handleChange}
              />
            </div>

            {/* Description */}

            <div className="form-group full-width">

              <label htmlFor="animal-description">
                Description
              </label>

              <textarea
                id="animal-description"
                name="description"
                placeholder="Enter animal description"
                value={formData.description}
                onChange={handleChange}
                rows="4"
              />
            </div>

            {/* Pet Image URL */}

            <div className="form-group full-width">

              <label htmlFor="animal-image">
                Pet Image URL
              </label>

              <input
                id="animal-image"
                type="url"
                name="imageUrl"
                placeholder="https://example.com/pet.jpg"
                value={formData.imageUrl}
                onChange={handleChange}
              />

              <small className="image-help-text">
                Enter a direct image URL of the animal.
              </small>

              {/* New Animal Image Preview */}

              {formData.imageUrl && !imageError && (
                <div className="pet-preview-container">

                  <img
                    key={formData.imageUrl}
                    src={formData.imageUrl.trim()}
                    alt="Pet preview"
                    className="pet-image-preview"
                    onError={() => setImageError(true)}
                  />

                  <button
                    type="button"
                    className="remove-image-btn"
                    onClick={() => {
                      setFormData((previous) => ({
                        ...previous,
                        imageUrl: "",
                      }));

                      setImageError(false);
                    }}
                  >
                    Remove Image
                  </button>

                </div>
              )}

              {imageError && (
                <p className="image-error-text">
                  Unable to load image. Please check the URL.
                </p>
              )}

            </div>

            {/* Add Animal Button */}

            <button
              type="submit"
              className="add-animal-btn"
              disabled={adding}
            >
              {adding ? "Adding..." : "Add Animal"}
            </button>

          </form>

        </section>

        {/* Success Message */}

        {success && (
          <div className="animals-success" role="status">
            {success}
          </div>
        )}

        {/* Error Message */}

        {error && (
          <div className="animals-error" role="alert">
            {error}
          </div>
        )}

        {/* My Animals Section */}

        <section className="animals-section">

          <div className="animals-section-header">

            <h2>My Animals</h2>

            <span>
              {animals.length} animal
              {animals.length !== 1 ? "s" : ""}
            </span>

          </div>

          {/* Loading */}

          {loading && (
            <div className="animals-message">
              Loading animals...
            </div>
          )}

          {/* No Animals */}

          {!loading && !error && animals.length === 0 && (
            <div className="animals-message">
              No animals found.
            </div>
          )}

          {/* Animals List */}

          {!loading && animals.length > 0 && (

            <div className="shelter-animals-list">

              {animals.map((animal) => (

                <div
                  className="shelter-animal-card"
                  key={animal._id}
                >

                  {/* Existing Animal Image */}

                  {animal.images?.length > 0 ? (

                    <img
                      key={animal.images[0]}
                      src={animal.images[0]}
                      alt={animal.name}
                      className="shelter-pet-image"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />

                  ) : (

                    <div className="pet-image-placeholder">
                      🐾
                      <span>No image available</span>
                    </div>

                  )}

                  {/* Animal Information */}

                  <div className="animal-card-content">

                    <h2>{animal.name}</h2>

                    <p>
                      <strong>Species:</strong>{" "}
                      {animal.species}
                    </p>

                    <p>
                      <strong>Breed:</strong>{" "}
                      {animal.breed || "Unknown breed"}
                    </p>

                    <p>
                      <strong>Age:</strong>{" "}
                      {animal.age} years
                    </p>

                    <p>
                      <strong>Gender:</strong>{" "}
                      {animal.gender}
                    </p>

                    {animal.location && (
                      <p>
                        <strong>Location:</strong>{" "}
                        {animal.location}
                      </p>
                    )}

                    {animal.description && (
                      <p className="animal-description">
                        {animal.description}
                      </p>
                    )}

                  </div>

                  {/* Adoption Status */}

                  <span
                    className={`animal-status ${animal.adoptionStatus}`}
                  >
                    {animal.adoptionStatus}
                  </span>

                  {/* Update Photo Section */}

                  <div className="pet-photo-actions">

                    {/* Update Photo Button */}

                    {editingAnimalId !== animal._id && (

                      <button
                        type="button"
                        className="update-photo-btn"
                        disabled={updatingImage}
                        onClick={() => handleEditPhoto(animal)}
                      >
                        Update Photo
                      </button>

                    )}

                    {/* Photo Editing Form */}

                    {editingAnimalId === animal._id && (

                      <div className="edit-photo-section">

                        <h3>Update Pet Photo</h3>

                        <label
                          htmlFor={`edit-image-${animal._id}`}
                        >
                          Image URL
                        </label>

                        <input
                          id={`edit-image-${animal._id}`}
                          type="url"
                          placeholder="Enter new image URL"
                          value={editImageUrl}
                          disabled={updatingImage}
                          onChange={(e) => {
                            setEditImageUrl(e.target.value);
                            setEditImageError(false);
                            setEditImageLoaded(false);
                            setUpdatePhotoError("");
                          }}
                        />

                        {/* Updated Photo Preview */}

                        {editImageUrl.trim() &&
                          !editImageError && (

                          <div className="edit-photo-preview">

                            <img
                              key={editImageUrl}
                              src={editImageUrl.trim()}
                              alt={`${animal.name} preview`}
                              onLoad={() => {
                                setEditImageLoaded(true);
                              }}
                              onError={() => {
                                setEditImageError(true);
                                setEditImageLoaded(false);
                              }}
                            />

                          </div>

                        )}

                        {/* Invalid Image Error */}

                        {editImageError && (

                          <p className="image-error-text">
                            Unable to load image.
                            Please check the URL.
                          </p>

                        )}

                        {/* Update API Error */}

                        {updatePhotoError && (

                          <p
                            className="image-error-text"
                            role="alert"
                          >
                            {updatePhotoError}
                          </p>

                        )}

                        {/* Save and Cancel Buttons */}

                        <div className="edit-photo-buttons">

                          <button
                            type="button"
                            className="save-photo-btn"
                            disabled={
                              updatingImage ||
                              !editImageLoaded
                            }
                            onClick={() =>
                              handleUpdatePhoto(animal)
                            }
                          >
                            {updatingImage
                              ? "Saving..."
                              : "Save Photo"}
                          </button>

                          <button
                            type="button"
                            className="cancel-photo-btn"
                            disabled={updatingImage}
                            onClick={handleCancelPhoto}
                          >
                            Cancel
                          </button>

                        </div>

                      </div>

                    )}

                  </div>

                </div>

              ))}

            </div>

          )}

        </section>

      </main>

    </div>
  );
}

export default ShelterAnimals;