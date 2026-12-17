import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import RescueBoard from "../components/RescueBoard";

export default function RescueQueue() {
  const location = useLocation();
  return <div className="rescue-page">
    <Navbar />
    <main className="rescue-wrap">
      <Link to="/shelter/dashboard">← Shelter dashboard</Link>
      <h1>Animal rescue</h1>
      <p>Accept only if your team can respond. Requests update every 15 seconds.</p>
      <RescueBoard key={location.key} />
    </main>
  </div>;
}
