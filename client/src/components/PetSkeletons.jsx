export default function PetSkeletons() {
  return <div className="animal-grid" role="status" aria-label="Loading pets">
    {[1,2,3].map(i => <div className="pet-skeleton" key={i} aria-hidden="true"><i/><i/><i/></div>)}
  </div>;
}
