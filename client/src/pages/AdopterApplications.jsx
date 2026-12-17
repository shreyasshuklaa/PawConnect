import { useEffect, useState } from "react";
import { loadDashboard } from "../loadDashboard";
import Navbar from "../components/Navbar";
import ApplicationTimeline from "../components/ApplicationTimeline";
import BackButton from "../components/BackButton";
import "./AdopterApplications.css";

function AdopterApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchApplications = (signal) =>
    loadDashboard("adoptions/my", signal)
      .then(data => {
        if (signal?.aborted) return;
        setError("");
        setApplications(data.applications || []);
      })
      .catch(error => {
        if (!signal?.aborted) setError(error.message);
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });

  useEffect(() => {
    const controller = new AbortController();
    fetchApplications(controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <div className="adopter-applications-page">
      <Navbar />

      <main className="adopter-applications-container">
        <BackButton fallback="/animals" />

        <div className="adopter-applications-header">
          <span>ADOPTER DASHBOARD</span>

          <h1>My Applications</h1>

          <p>
            Track the status of your pet adoption applications.
          </p>
          <button className="track-refresh" disabled={loading} onClick={() => {
            setLoading(true);
            fetchApplications();
          }}>{loading ? "Checking…" : "Refresh status"}</button>
        </div>

        {loading && (
          <div className="applications-message">
            Loading applications...
          </div>
        )}

        {error && (
          <div className="applications-error">
            {error}
          </div>
        )}

        {!loading &&
          !error &&
          applications.length === 0 && (
            <div className="applications-message">
              You have not submitted any adoption applications yet.
            </div>
          )}

        {!loading &&
          !error &&
          applications.length > 0 && (
            <div className="adopter-applications-list">
              {applications.map((application) => (
                <div
                  className="adopter-application-card"
                  key={application._id}
                >
                  <div className="application-card-top">
                    <div>
                      <h2>
                        {application.animal?.name ||
                          "Unknown Animal"}
                      </h2>

                      <p className="animal-info">
                        {application.animal?.species} •{" "}
                        {application.animal?.breed} •{" "}
                        {application.animal?.age} years •{" "}
                        {application.animal?.gender}
                      </p>
                    </div>

                    <span
                      className={`adopter-application-status ${application.status}`}
                    >
                      {application.status}
                    </span>
                  </div>

                  <ApplicationTimeline application={application} />
                  <div className="organization-info">
                    <h3>Organization</h3>

                    <p>
                      <strong>Name:</strong>{" "}
                      {application.organization?.name || "N/A"}
                    </p>

                    <p>
                      <strong>Email:</strong>{" "}
                      {application.organization?.email || "N/A"}
                    </p>
                  </div>

                  <div className="adopter-application-message">
                    <h3>Your Message</h3>

                    <p>{application.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
      </main>
    </div>
  );
}

export default AdopterApplications;
