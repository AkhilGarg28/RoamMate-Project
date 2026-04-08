/**
 * GeocodingService — abstracts Nominatim (default) and Mapbox geocoding APIs.
 * Returns Promise<Array<{ displayName, lat, lng }>>
 * Never throws — all errors are caught and return [].
 */

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const MAPBOX_BASE = 'https://api.mapbox.com/geocoding/v5/mapbox.places';

/**
 * Fetch location suggestions for the given query string.
 * @param {string} query
 * @returns {Promise<Array<{ displayName: string, lat: number, lng: number }>>}
 */
export async function fetchSuggestions(query) {
  // Guard: short inputs should not trigger API calls
  if (!query || query.length < 2) {
    return [];
  }

  try {
    const token = typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_MAPBOX_TOKEN
      : undefined;

    if (token) {
      return await fetchMapbox(query, token);
    }
    return await fetchNominatim(query);
  } catch {
    return [];
  }
}

async function fetchNominatim(query) {
  const url = `${NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=5`;
  const response = await fetch(url);
  if (!response.ok) return [];
  const data = await response.json();
  return data
    .map((result) => ({
      displayName: result.display_name,
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
    }))
    .slice(0, 5);
}

async function fetchMapbox(query, token) {
  const url = `${MAPBOX_BASE}/${encodeURIComponent(query)}.json?limit=5&access_token=${token}`;
  const response = await fetch(url);
  if (!response.ok) return [];
  const data = await response.json();
  return (data.features || [])
    .map((feature) => ({
      displayName: feature.place_name,
      lat: feature.center[1],
      lng: feature.center[0],
    }))
    .slice(0, 5);
}
