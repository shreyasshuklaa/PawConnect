import { useFavorites, toggleFavorite } from "../favorites";

export default function SavePet({ id, name }) {
  const saved = useFavorites().includes(id);
  const label = (saved ? "Remove " : "Save ") + name + (saved ? " from favourites" : " to favourites");
  return <button type="button" className="save-pet" aria-label={label} title={label}
    onClick={() => toggleFavorite(id, name)}>
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
      fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9">
      <path d="M12 21 3 12C-3 4 7-1 12 6c5-7 15-2 9 6Z" />
    </svg>
  </button>;
}
