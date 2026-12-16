// Shared initial load for the adopter and shelter pages.
export async function loadDashboard(path, signal) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Please sign in to continue.");
  const response = await fetch("http://localhost:5000/api/" + path, {
    signal,
    headers: { Authorization: "Bearer " + token },
  });
  const data = await response.json();
  if (response.status === 404 && path === "organizations/my") return { organization: null };
  if (!response.ok) throw new Error(data.message || "Could not load your records.");
  return data;
}
