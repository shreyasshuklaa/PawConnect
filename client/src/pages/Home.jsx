import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import PetCard from "../components/PetCard";
import Footer from "../components/Footer";
import PetSkeletons from "../components/PetSkeletons";
import Discovery from "../components/Discovery";
import Faq from "../components/Faq";
import "./Home.css";

function Home() {

  const [featuredPets, setFeaturedPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch featured pets from database
  useEffect(() => {

    const controller = new AbortController();

    const fetchFeaturedPets = async () => {

      try {

        setLoading(true);
        setError("");

        const response = await fetch(
          "/api/animals?adoptionStatus=available&limit=3&page=1",
          {
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load featured pets."
          );
        }

        setFeaturedPets(
          (data.animals || []).slice(0, 3)
        );

      } catch (error) {

        if (error.name !== "AbortError") {
          setError(error.message);
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    };

    fetchFeaturedPets();

    return () => controller.abort();

  }, []);

  return (

    <div className="home-page">

      <Navbar />

      {/* ================= HERO SECTION ================= */}

      <section className="hero">

        <div className="hero-content">

          <span className="hero-badge">
            🐾 Every Paw Deserves a Home
          </span>

          <h1>
            Give a Paw.
            <br />
            <span>Change a Life.</span>
          </h1>

          <p>
            Find loving pets, connect with trusted shelters,
            and help animals find the safe and caring homes
            they deserve.
          </p>

          <div className="hero-buttons">

            <Link to="/animals" className="primary-btn">
              Find a Pet →
            </Link>

            <Link to="/register" className="secondary-btn">
              Join PawConnect
            </Link>

          </div>

          <Link to="/report-rescue" className="rescue-entry">
            <span aria-hidden="true">✚</span>
            <span>Report an injured animal <small>Photo &amp; location · No login needed</small></span>
            <span aria-hidden="true">→</span>
          </Link>

          <div className="hero-trust">

            <span>✓ Trusted Shelters</span>
            <span>✓ Verified Listings</span>
            <span>✓ Adoption Support</span>

          </div>

        </div>

        <div className="hero-visual" aria-hidden="true"
          onPointerMove={event => {
            if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            const disc = event.currentTarget;
            const rect = disc.getBoundingClientRect();
            disc.style.setProperty("--look-x", ((event.clientX - rect.left) / rect.width - 0.5) * 10 + "px");
            disc.style.setProperty("--look-y", ((event.clientY - rect.top) / rect.height - 0.5) * 8 + "px");
          }}
          onPointerLeave={event => {
            event.currentTarget.style.removeProperty("--look-x");
            event.currentTarget.style.removeProperty("--look-y");
          }}>
          <div className="puppy">
            <div className="puppy-tag">♥</div>
            <div className="puppy-body" />
            <div className="puppy-head">
              <i className="ear" /><i className="ear right" />
              <i className="eye" /><i className="eye right" />
              <div className="muzzle"><i /></div>
            </div>
            <i className="paw" /><i className="paw right" />
          </div>
        </div>

      </section>

      <Discovery />
      {/* ================= STATS SECTION ================= */}

      <section className="stats-section">

        <div className="stat-item">
          <h3>500+</h3>
          <p>Animals Rescued</p>
        </div>

        <div className="stat-item">
          <h3>120+</h3>
          <p>Trusted Shelters</p>
        </div>

        <div className="stat-item">
          <h3>300+</h3>
          <p>Successful Adoptions</p>
        </div>

        <div className="stat-item">
          <h3>1000+</h3>
          <p>Happy Users</p>
        </div>

      </section>

      {/* ================= FEATURED PETS ================= */}

      <section className="featured-pets">

        <h2>Meet Our Featured Pets</h2>

        <p>
          These lovely animals are waiting for a loving forever home.
        </p>

        {/* Loading State */}

        {loading && (
          <PetSkeletons />
        )}

        {/* Error State */}

        {!loading && error && (
          <p role="alert">
            {error}
          </p>
        )}

        {/* Empty State */}

        {!loading &&
          !error &&
          featuredPets.length === 0 && (

            <p>
              No pets are currently available.
              Please check back soon.
            </p>

        )}

        {/* Dynamic Pet Cards */}

        {!loading &&
          !error &&
          featuredPets.length > 0 && (

            <div className="pet-grid">

              {featuredPets.map((animal) => (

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

        <Link to="/animals" className="view-all-btn">
          View All Pets →
        </Link>

      </section>

      {/* ================= HOW IT WORKS ================= */}

      <section className="how-it-works">

        <div className="section-heading">

          <span>Simple & Easy</span>

          <h2>How PawConnect Works</h2>

          <p>
            Finding a loving companion has never been easier.
          </p>

        </div>

        <div className="steps-container">

          {/* STEP 1: FIND A PET */}

          <Link
            to="/animals"
            className="step-card step-card-link"
          >

            <div className="step-icon">🔍</div>

            <span className="step-number">01</span>

            <h3>Find a Pet</h3>

            <p>
              Browse pets from trusted shelters and find
              the one that matches your heart.
            </p>

          </Link>

          {/* STEP 2: APPLY FOR ADOPTION */}

          <Link
            to="/animals"
            className="step-card step-card-link"
          >

            <div className="step-icon">📝</div>

            <span className="step-number">02</span>

            <h3>Apply for Adoption</h3>

            <p>
              Submit a simple adoption application and
              tell the shelter why you are a good match.
            </p>

          </Link>

          {/* STEP 3: BRING THEM HOME */}

          <Link
            to="/adopter/applications"
            className="step-card step-card-link"
          >

            <div className="step-icon">❤️</div>

            <span className="step-number">03</span>

            <h3>Bring Them Home</h3>

            <p>
              Connect with the shelter, complete the process,
              and give your new friend a forever home.
            </p>

          </Link>

        </div>

      </section>

      {/* ================= SHELTER CTA ================= */}

      <section className="shelter-section">

        <div className="shelter-content">

          <span className="shelter-badge">
            For Shelters & NGOs
          </span>

          <h2>
            Help More Animals Find
            <span> Loving Homes.</span>
          </h2>

          <p>
            Join PawConnect and reach more potential adopters.
            Manage your animal listings, receive adoption applications,
            and make the adoption process easier.
          </p>

          <div className="shelter-features">

            <div>✓ Create animal listings</div>

            <div>✓ Manage adoption applications</div>

            <div>✓ Connect with potential adopters</div>

          </div>

          <Link to="/register" className="shelter-btn">
            Register Your Shelter →
          </Link>

        </div>

        <div className="shelter-visual">
          🏠🐕
        </div>

      </section>

      {/* ================= ABOUT PAWCONNECT ================= */}

      <section className="about-section">

        <div className="about-visual">
          🐾❤️
        </div>

        <div className="about-content">

          <span>ABOUT PAWCONNECT</span>

          <h2>
            Connecting Paws With
            <span> People Who Care.</span>
          </h2>

          <p>
            PawConnect is a platform built to make animal adoption
            simpler, safer and more accessible.
          </p>

          <p>
            We connect adopters with trusted shelters and rescue
            organizations, helping animals find caring forever homes.
          </p>

          <Link to="/animals" className="about-btn">
            Explore Available Pets →
          </Link>

        </div>

      </section>

      <Faq />
      {/* ================= FINAL CTA ================= */}

      <section className="final-cta">

        <div className="final-cta-content">

          <span>MAKE A DIFFERENCE</span>

          <h2>
            One Adoption Can
            <br />
            <strong>Change Two Lives.</strong>
          </h2>

          <p>
            Give an animal a second chance and bring a new
            companion into your life.
          </p>

          <Link to="/animals" className="cta-btn">
            Start Your Adoption Journey →
          </Link>

        </div>

      </section>

      <Footer />

    </div>
  );
}

export default Home;
