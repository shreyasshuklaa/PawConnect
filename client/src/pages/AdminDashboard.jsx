import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import RescueBoard from "../components/RescueBoard";
import { notify } from "../notify";
import "./AdminDashboard.css";

const shelterStates = ["pending", "approved", "rejected"];
const animalStates = ["available", "adopted", "pending"];
const date = value => value ? new Date(value).toLocaleDateString("en-IN", {
  day: "numeric", month: "short", year: "numeric",
}) : "Not recorded";

async function request(path, options) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Sign in as an administrator to continue.");
  const response = await fetch("/api/organizations" + path, {
    ...options, headers: { Authorization: "Bearer " + token },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "Could not load shelter data. Check the server.");
  }
  return response.json();
}

function Stats({ counts, states, label }) {
  const total = states.reduce((n, key) => n + (counts[key] || 0), 0);
  return <dl className="pc-stats">
    {["total", ...states].map(key => <div key={key}>
      <dt>{key === "total" ? label : key}</dt>
      <dd>{key === "total" ? total : counts[key] || 0}</dd>
    </div>)}
  </dl>;
}

function AnimalCard({ animal: pet }) {
  const [index, setIndex] = useState(0);
  const image = pet.images?.[index];
  return <article className="pc-card pc-pet">
    {image ? <img loading="lazy" src={image} alt={pet.name} onError={() => setIndex(index + 1)} />
      : <div className="pc-placeholder">No photo available</div>}
    <div className="pc-body">
      <div className="pc-row">
        <h3>{pet.name}</h3>
        <span className="pc-badge" data-state={pet.adoptionStatus}>{pet.adoptionStatus}</span>
      </div>
      <p>{pet.breed || pet.species} · {pet.age} {pet.age === 1 ? "year" : "years"} · {pet.gender}</p>
      <details>
        <summary>View details</summary>
        <p>{pet.species} · {pet.location || "Location not listed"}</p>
        <p>{pet.description || "No description provided."}</p>
        <p>Listed on {date(pet.createdAt)}</p>
        {pet.adoptionStatus === "adopted" && (
          pet.approvals.length ? pet.approvals.map(record =>
            <section className="pc-record" key={record._id}>
              <h4>Adoption approved · {date(record.reviewedAt)}</h4>
              <p>{record.applicant?.name || "Adopter unavailable"}</p>
              <p>{record.applicant?.email}</p>
              <strong>Application message</strong>
              <p>{record.message}</p>
            </section>
          ) : <p>No approved application on file.</p>
        )}
        <Link to={"/animals/" + pet._id}>Open full gallery →</Link>
      </details>
    </div>
  </article>;
}

function Workspace({ id, initialFilter }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [filter, setFilter] = useState(initialFilter);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    request(id ? "/shelters/" + id : "", { signal: controller.signal })
      .then(setData)
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [id]);

  async function decide(shelter, action) {
    setBusy(shelter._id);
    setNotice("");
    setError("");
    try {
      const { organization } = await request("/" + shelter._id + "/" + action, { method: "PUT" });
      const verificationStatus = organization.verificationStatus;
      window.dispatchEvent(new Event("paw:alerts"));
      const update = item => item._id === shelter._id ? { ...item, verificationStatus } : item;
      setData(previous => id ? { ...previous, shelter: update(previous.shelter) }
        : { shelters: previous.shelters.map(update) });
      notify(shelter.name + " is now " + verificationStatus + ".");
      setNotice(shelter.name + " is now " + verificationStatus + ".");
    } catch (err) {
      setError(err.message);
      notify(err.message, true);
    } finally {
      setBusy("");
    }
  }

  if (!data) return error ? <div role="alert">{error} <button onClick={() => window.location.reload()}>Retry</button></div>
    : <p role="status">Loading shelter records…</p>;

  const items = id ? data.animals : data.shelters;
  const states = id ? animalStates : shelterStates;
  const status = item => id ? item.adoptionStatus : item.verificationStatus;
  const counts = {};
  const totals = {};
  for (const item of items) {
    counts[status(item)] = (counts[status(item)] || 0) + 1;
    if (!id) for (const key of animalStates) totals[key] = (totals[key] || 0) + (item.counts[key] || 0);
  }
  const matches = items.filter(item =>
    (filter === "all" || status(item) === filter) &&
    [item.name, item.address, item.breed, item.location, item.species].join(" ")
      .toLowerCase().includes(search.trim().toLowerCase())
  );

  function shelterCard(item) {
    return <article className="pc-card pc-body" key={item._id}>
      <div className="pc-row">
        <h3>{id ? "Shelter profile" : item.name}</h3>
        <span className="pc-badge" data-state={item.verificationStatus}>{item.verificationStatus}</span>
      </div>
      <p>{item.address}</p>
      {id ? <>
        <dl className="pc-contact">
          <div><dt>Email</dt><dd>{item.email}</dd></div>
          <div><dt>Phone</dt><dd>{item.phone || "Not provided"}</dd></div>
          <div><dt>Registration no.</dt><dd>{item.registrationNumber || "Not provided"}</dd></div>
          <div><dt>Joined PawConnect</dt><dd>{date(item.createdAt)}</dd></div>
        </dl>
        <p>{item.description || "No shelter description provided."}</p>
      </> : <Stats states={animalStates} counts={item.counts} label="Animals" />}
      <div className="pc-actions">
        {!id && <Link to={"/admin/shelters/" + item._id}>View details →</Link>}
        {item.verificationStatus === "pending" && ["approve", "reject"].map(action =>
          <button key={action} disabled={!!busy} data-action={action}
            onClick={() => decide(item, action)}>{action}</button>)}
        {busy === item._id && <span role="status">Saving…</span>}
      </div>
    </article>;
  }

  return <>
    <div className="pc-row">
      <h1>{id ? data.shelter.name : "Shelter management"}</h1>
      <button disabled={!!busy} onClick={() => window.location.reload()}>Refresh</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {id && shelterCard(data.shelter)}
    {id && <RescueBoard shelterId={id} />}
    <Stats counts={counts} states={states} label={id ? "Animals" : "Shelters"} />
    {!id && <Stats counts={totals} states={animalStates} label="Animals" />}
    <div className="pc-row pc-toolbar">
      <h2>{id ? "Animal listings" : "Shelter directory"} ({matches.length})</h2>
      <input type="search" aria-label={id ? "Search animals" : "Search shelters"}
        placeholder={id ? "Search by name, breed or location" : "Search by name or address"}
        value={search} onChange={e => setSearch(e.target.value)} />
    </div>
    <div className="pc-actions">
      {["all", ...states].map(key => <button key={key} aria-pressed={filter === key}
        onClick={() => setFilter(key)}>{key} ({key === "all" ? items.length : counts[key] || 0})</button>)}
    </div>
    <div className={"pc-grid" + (id ? " pc-listings" : "")}>
      {id ? matches.map(item => <AnimalCard key={item._id} animal={item} />) : matches.map(shelterCard)}
    </div>
    {!matches.length && <p role="status">{items.length ? "No matches. Try another filter or search." :
      id ? "This shelter has no animal listings yet." : "No shelters registered yet."}</p>}
  </>;
}

export default function AdminDashboard() {
  const { id } = useParams();
  const location = useLocation();
  const pending = !id && new URLSearchParams(location.search).get("status") === "pending";
  return <div className="admin-dashboard">
    <Navbar />
    <main className="pc-admin">
      <Link to={id ? "/admin/dashboard" : "/"}>← {id ? "All shelters" : "Home"}</Link>
      <Workspace key={location.key} id={id} initialFilter={pending ? "pending" : "all"} />
    </main>
  </div>;
}
