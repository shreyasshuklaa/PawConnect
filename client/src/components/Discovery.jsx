import { Link, useNavigate } from "react-router-dom";

const categories = [["dog", "Dogs", "🐶"], ["cat", "Cats", "🐱"], ["other", "Other pets", "🐰"]];

export default function Discovery() {
  const navigate = useNavigate();
  function search(event) {
    event.preventDefault();
    const params = new URLSearchParams(new FormData(event.currentTarget));
    navigate("/animals?" + params);
  }
  return <section className="discovery" aria-label="Find a companion">
    <form role="search" onSubmit={search}>
      <input name="search" aria-label="Search pets by name, breed or location" type="search"
        placeholder="Name, breed or location" />
      <select name="species" aria-label="Pet type">
        <option value="">All pets</option>
        {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button>Search pets →</button>
    </form>
    <h2>Browse by category</h2>
    <div className="pet-categories">
      {categories.map(([value, label, icon]) => <Link key={value} to={"/animals?species=" + value}>
        <span aria-hidden="true">{icon}</span>{label}<b aria-hidden="true">↗</b>
      </Link>)}
    </div>
  </section>;
}
