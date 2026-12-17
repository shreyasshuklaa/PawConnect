export const rescueBase = "/api/rescues";

export function mapUrl({ latitude, longitude, landmark }) {
  const query = latitude != null ? latitude + "," + longitude : landmark;
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
}

export function authHeaders() {
  return { Authorization: "Bearer " + localStorage.getItem("token") };
}

export async function rescueApi(path, options = {}) {
  const response = await fetch(rescueBase + path, { headers: authHeaders(), ...options });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || "Could not load rescue requests.");
    error.status = response.status;
    throw error;
  }
  return data;
}
