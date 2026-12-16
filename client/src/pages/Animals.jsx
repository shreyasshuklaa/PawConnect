import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { useSearchParams } from "react-router-dom";
import PetSkeletons from "../components/PetSkeletons";
import PetCard from "../components/PetCard";
import "./Animals.css";

const initialFilters = {
  search: "",
  species: "",
  gender: "",
};

function Animals() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const species = params.get("species") || "";
  const gender = params.get("gender") || "";
  const page = Math.max(1, Number.parseInt(params.get("page"), 10) || 1);
  return <Results key={params.toString()} appliedFilters={{ search, species, gender }}
    page={page} setParams={setParams} />;
}

function Results({ appliedFilters, page, setParams }) {
  const [animals, setAnimals] = useState([]);
  const [filters, setFilters] = useState(appliedFilters);
  const [retry, setRetry] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [totalPages, setTotalPages] = useState(1);
  const [totalAnimals, setTotalAnimals] = useState(0);

  // Fetch animals from backend
  useEffect(() => {
    const controller = new AbortController();

    const fetchAnimals = async () => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams();

        if (appliedFilters.search.trim()) {
          params.append(
            "search",
            appliedFilters.search.trim()
          );
        }

        if (appliedFilters.species) {
          params.append("species", appliedFilters.species);
        }

        if (appliedFilters.gender) {
          params.append("gender", appliedFilters.gender);
        }

        params.append("adoptionStatus", "available");
        params.append("page", page);
        params.append("limit", 12);

        const response = await fetch(
          `http://localhost:5000/api/animals?${params.toString()}`,
          {
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch animals"
          );
        }

        if (!controller.signal.aborted) {
          setAnimals(data.animals || []);
          setTotalAnimals(
            data.totalAnimals ?? data.animals?.length ?? 0
          );
          setTotalPages(data.totalPages || 1);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setError(
            "Unable to load animals. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAnimals();

    return () => controller.abort();
  }, [appliedFilters, page, retry]);

  // Handle filter changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Search animals
  const handleSearch = (e) => {
    e.preventDefault();

    setParams(filters);
  };

  // Reset all filters
  const handleReset = () => {
    setFilters({ ...initialFilters });
    setParams({});
  };

  // Pagination
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setParams({ ...appliedFilters, page: newPage });
    }
  };

  return (
    <div className="animals-page">
      <Navbar />

      {/* PAGE HEADER */}
      <section className="animals-header">
        <div>
          <span>FIND YOUR COMPANION</span>

          <h1>Find a Pet</h1>

          <p>
            Discover loving animals from trusted shelters
            waiting for their forever home.
          </p>
        </div>
      </section>

      {/* SEARCH AND FILTER */}
      <section className="animal-search-section">
        <form
          className="animal-search"
          onSubmit={handleSearch}
        >
          <input
            type="text"
            name="search"
            aria-label="Search pets"
            placeholder="Search by name, breed or location..."
            value={filters.search}
            onChange={handleChange}
          />

          <select
            name="species"
            aria-label="Filter by species"
            value={filters.species}
            onChange={handleChange}
          >
            <option value="">All Species</option>
            <option value="dog">Dog</option>
            <option value="cat">Cat</option>
            <option value="other">Other</option>
          </select>

          <select
            name="gender"
            aria-label="Filter by gender"
            value={filters.gender}
            onChange={handleChange}
          >
            <option value="">All Genders</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>

          <button type="submit" disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>

          <button
            type="button"
            className="reset-filter-btn"
            onClick={handleReset}
          >
            Reset
          </button>
        </form>
      </section>

      {/* PET LIST */}
      <section className="animals-list">
        <div className="animals-list-header">
          <div>
            <h2>Available Pets</h2>

            <p>Find your perfect companion.</p>
          </div>

          {!loading && !error && (
            <span className="pet-result-count">
              {totalAnimals}{" "}
              {totalAnimals === 1 ? "pet" : "pets"} found
            </span>
          )}
        </div>

        {/* LOADING */}
        {loading && (
          <PetSkeletons />
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="animals-error-state" role="alert">
            <h3>Something went wrong</h3>

            <p>{error}</p>

            <button
              type="button"
              onClick={() => setRetry(previous => previous + 1)}
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && animals.length === 0 && (
          <div className="animals-empty-state">
            <span>🐾</span>

            <h3>No pets found</h3>

            <p>
              Try changing your search or clearing
              the selected filters.
            </p>

            <button
              type="button"
              onClick={handleReset}
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* PET CARDS */}
        {!loading && !error && animals.length > 0 && (
          <div className="animal-grid">
            {animals.map((animal) => (
              <PetCard
                key={animal._id}
                id={animal._id}
                name={animal.name}
                species={animal.species}
                breed={animal.breed}
                age={animal.age}
                gender={animal.gender}
                location={animal.location}
                image={animal.images?.[0] || ""}
                adoptionStatus={animal.adoptionStatus}
              />
            ))}
          </div>
        )}

        {/* PAGINATION */}
        {!loading && !error && totalPages > 1 && (
          <div className="animals-pagination">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => handlePageChange(page - 1)}
            >
              ← Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => handlePageChange(page + 1)}
            >
              Next →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export default Animals;
