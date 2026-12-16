/* Hinundayan Hazard & Evacuation WebGIS
   Data coordinates are GeoJSON [longitude, latitude].
   This file first fetches the external GeoJSON, then uses an embedded fallback
   so the same project can also be pasted into CodePen. */
"use strict";

const MAP_CENTER = [10.3485, 125.2465];
const MAP_ZOOM = 13;
// Primary reference marker is the supplied Amaga screening point, NOT a verified command center.
const REFERENCE_POINT = { name: "Amaga Screening Point (unverified)", latitude: 10.323400, longitude: 125.246720 };

const COLORS = {
  high: "#D62828", moderate: "#F4A261", low: "#2A9D62",
  facility: "#1677B8", proposed: "#7952A3", unclassified: "#929DA5"
};

const map = L.map("map", { preferCanvas: true }).setView(MAP_CENTER, MAP_ZOOM);
const streets = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
});
const imagery = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 19, attribution: "Tiles &copy; Esri"
});
streets.addTo(map);
L.control.layers({"OpenStreetMap": streets, "Esri World Imagery": imagery}, null, {collapsed: true}).addTo(map);

const layers = {
  flood: L.layerGroup().addTo(map),
  landslide: L.layerGroup().addTo(map),
  facilities: L.layerGroup().addTo(map),
  proposed: L.layerGroup().addTo(map),
  screening: L.layerGroup().addTo(map)
};

function safe(value, fallback="Not provided") {
  return value === null || value === undefined || String(value).trim() === "" ? fallback : String(value);
}
function popupHTML(p, latlng) {
  const type = safe(p.feature_type);
  const risk = safe(p.risk_level);
  const remarks = safe(p.remarks);
  const coords = `${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`;
  const extra = p.feature_type === "Evacuation Center"
    ? `<div class="popup-line"><span class="popup-label">Facility status:</span> ${safe(p.facility_status)}</div>`
    : p.feature_type === "Screening"
      ? `<div class="popup-line"><span class="popup-label">Flood risk:</span> ${safe(p.flood_risk)}</div><div class="popup-line"><span class="popup-label">Landslide risk:</span> ${safe(p.landslide_risk)}</div><div class="popup-line"><span class="popup-label">Screening status:</span> ${safe(p.status)}</div>`
      : (p.original_risk_label ? `<div class="popup-line"><span class="popup-label">Original risk label:</span> ${safe(p.original_risk_label)}</div>` : "");
  return `<div class="popup-title">${safe(p.name)}</div>
    <div class="popup-line"><span class="popup-label">Feature type:</span> ${type}</div>
    <div class="popup-line"><span class="popup-label">Barangay:</span> ${safe(p.barangay)}</div>
    <div class="popup-line"><span class="popup-label">Risk level:</span> ${risk}</div>${extra}
    <div class="popup-line"><span class="popup-label">Coordinates:</span> ${coords}</div>
    <div class="popup-line"><span class="popup-label">Remarks:</span> ${remarks}</div>`;
}
function colorFor(p) {
  if (p.feature_type === "Evacuation Center") {
    return p.facility_status === "Proposed" ? COLORS.proposed : COLORS.facility;
  }
  const r = String(p.risk_level || "").toLowerCase();
  if (r === "high") return COLORS.high;
  if (r === "moderate" || r === "low/moderate") return COLORS.moderate;
  if (r === "low") return COLORS.low;
  return COLORS.unclassified;
}
function targetLayer(p) {
  if (p.feature_type === "Flood") return layers.flood;
  if (p.feature_type === "Landslide") return layers.landslide;
  if (p.feature_type === "Evacuation Center") return p.facility_status === "Proposed" ? layers.proposed : layers.facilities;
  return layers.screening;
}
function renderFeature(feature, layer) {
  const p = feature.properties || {};
  layer.bindPopup(popupHTML(p, layer.getLatLng()));
}
function pointStyle(feature, latlng) {
  const p = feature.properties || {};
  const color = colorFor(p);
  const isFacility = p.feature_type === "Evacuation Center";
  const marker = L.circleMarker(latlng, {
    radius: isFacility ? 8 : (p.feature_type === "Screening" ? 7 : 7),
    color: "#ffffff", weight: 1.6, fillColor: color, fillOpacity: 0.94
  });
  renderFeature(feature, marker);
  marker.addTo(targetLayer(p));
  return marker;
}
function setStatus(message, isError=false) {
  const el = document.getElementById("data-status");
  el.textContent = message;
  el.style.color = isError ? "#b42318" : "#28734c";
}
function updateCounts(data) {
  const all = data.features || [];
  const count = t => all.filter(f => f.properties && f.properties.feature_type === t).length;
  document.getElementById("count-total").textContent = all.length;
  document.getElementById("count-flood").textContent = count("Flood");
  document.getElementById("count-landslide").textContent = count("Landslide");
  document.getElementById("count-facility").textContent = count("Evacuation Center");
  document.getElementById("count-screen").textContent = count("Screening");
}
function validateGeoJSON(data) {
  if (!data || data.type !== "FeatureCollection" || !Array.isArray(data.features)) {
    throw new Error("The data is not a valid GeoJSON FeatureCollection.");
  }
  for (const [i, f] of data.features.entries()) {
    if (!f || f.type !== "Feature" || !f.geometry || f.geometry.type !== "Point" ||
        !Array.isArray(f.geometry.coordinates) || f.geometry.coordinates.length < 2) {
      throw new Error(`Invalid point geometry at feature ${i + 1}.`);
    }
    const [lon, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || lon < -180 || lon > 180 || lat < -90 || lat > 90) {
      throw new Error(`Invalid [longitude, latitude] at feature ${i + 1}.`);
    }
    if (!f.properties || !f.properties.name || !f.properties.feature_type) {
      throw new Error(`Missing name or feature_type at feature ${i + 1}.`);
    }
  }
  return data;
}
async function loadSpatialData() {
  let data = null;
  let fetchNote = "";
  try {
    const response = await fetch("./data/hinundayan_hazards.geojson", {cache: "no-store"});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = validateGeoJSON(await response.json());
    fetchNote = "External GeoJSON loaded.";
  } catch (error) {
    if (window.HINUNDAYAN_GEOJSON) {
      data = validateGeoJSON(window.HINUNDAYAN_GEOJSON);
      fetchNote = "Using embedded GeoJSON fallback (works in CodePen).";
    } else {
      throw new Error(`Could not load spatial data. ${error.message}`);
    }
  }
  const geoLayer = L.geoJSON(data, {pointToLayer: pointStyle});
  updateCounts(data);
  const bounds = geoLayer.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds.pad(0.12), {maxZoom: 14});
  setStatus(`${fetchNote} ${data.features.length} features loaded.`);
  return data;
}
function connectLayerToggles() {
  const controls = [
    ["show-flood", layers.flood], ["show-landslide", layers.landslide],
    ["show-facilities", layers.facilities], ["show-proposed", layers.proposed],
    ["show-screening", layers.screening]
  ];
  controls.forEach(([id, layer]) => {
    document.getElementById(id).addEventListener("change", event => {
      if (event.target.checked) layer.addTo(map);
      else map.removeLayer(layer);
    });
  });
}
function addReferenceMarker() {
  const ref = L.marker([REFERENCE_POINT.latitude, REFERENCE_POINT.longitude]).addTo(map);
  ref.bindPopup(`<strong>${REFERENCE_POINT.name}</strong><br>Reference screening point only; not a verified MDRRMO/Municipal Hall location.`);
}
connectLayerToggles();
addReferenceMarker();
loadSpatialData().catch(error => {
  console.error(error);
  setStatus(error.message, true);
});
