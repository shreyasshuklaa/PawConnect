import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Favorites from "./pages/Favorites";
import Toast from "./components/Toast";
import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import PasswordRecovery from "./pages/PasswordRecovery";
import Register from "./pages/Register";
import Animals from "./pages/Animals";
import AnimalDetails from "./pages/AnimalDetails";
import AdoptionForm from "./pages/AdoptionForm";
import ShelterApplications from "./pages/ShelterApplications";
import AdopterApplications from "./pages/AdopterApplications";
import ShelterDashboard from "./pages/ShelterDashboard";
import ShelterAnimals from "./pages/ShelterAnimals";
import AdminDashboard from "./pages/AdminDashboard";
import ReportRescue from "./pages/ReportRescue";
import RescueQueue from "./pages/RescueQueue";
import "./rescue.css";


function App() {
  return (
    <BrowserRouter>
      <Toast />
      <Routes>
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/forgot-password" element={<PasswordRecovery key="forgot" />} />
        <Route path="/reset-password" element={<PasswordRecovery key="reset" reset />} />
        <Route path="/register" element={<Register />} />
        <Route path="/animals" element={<Animals />} />
        <Route path="/animals/:id" element={<AnimalDetails />} />
        <Route path="/adopt/:id" element={<AdoptionForm />} />
        <Route path="/shelter/applications" element={<ShelterApplications />} />
        <Route path="/adopter/applications" element={<AdopterApplications />} />
        <Route path="/shelter/dashboard" element={<ShelterDashboard />} /> 
        <Route path="/shelter/animals" element={<ShelterAnimals />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/report-rescue" element={<ReportRescue />} />
        <Route path="/shelter/rescues" element={<RescueQueue />} />
        <Route path="/admin/shelters/:id" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
