import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useFavorites, toggleFavorite } from "../favorites";
import Navbar from "../components/Navbar";
import PetCard from "../components/PetCard";
import PetSkeletons from "../components/PetSkeletons";

function SavedPets({ ids }) {
  const [records, setRecords] = useState({});
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      for (let start = 0; start < ids.length && !signal.aborted; start += 6) {
        const results = await Promise.all(ids.slice(start, start + 6).map(async id => {
          try {
            const response = await fetch("http://localhost:5000/api/animals/" + id, { signal });
            if (response.status === 404) return [id, { missing: true }];
            if (!response.ok) throw new Error();
            return [id, (await response.json()).animal];
          } catch {
            return [id, { error: true }];
          }
        }));
        if (!signal.aborted) setRecords(prev => ({ ...prev, ...Object.fromEntries(results) }));
      }
    }
    load();
    return () => controller.abort();
  }, [ids, retry]);

  if (!records[ids[0]]) return <PetSkeletons />;
  return <div className="animal-grid">
    {ids.map(id => {
      const pet = records[id];
      if (!pet) return <p key={id}>Loading…</p>;
      if (pet.error || pet.missing) return <div key={id} className="saved-error">
        <p>{pet.missing ? "This listing is no longer available." : "Unable to load this pet."}</p>
        {pet.error && <button onClick={() => setRetry(n => n + 1)}>Retry</button>}
        <button onClick={() => toggleFavorite(id, "Pet")}>Remove</button>
      </div>;
      return <PetCard key={id} {...pet} id={id} image={pet.images?.[0]} />;
    })}
  </div>;
}

export default function Favorites() {
  const ids = useFavorites();
  return <div className="animals-page">
    <Navbar />
    <main>
      <section className="animals-header">
        <h1>My favourites ({ids.length})</h1>
        <p>Saved in this browser{localStorage.getItem("token") ? " for your account" : " as a guest"}. Availability can change.</p>
      </section>
      <section className="animals-list">
        {ids.length ? <SavedPets ids={ids} /> :
          <div className="saved-empty"><h2>No favourites yet</h2>
            <p>Tap the heart on a pet to save them here.</p>
            <Link className="primary-btn" to="/animals">Find a Pet →</Link>
          </div>}
      </section>
    </main>
  </div>;
}
