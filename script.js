const STORAGE_KEY = "web_gis_p11_transportasi_sby";
const INITIAL_CENTER = [-7.285, 112.742];
const INITIAL_ZOOM = 12;

const CATEGORY_COLORS = {
  "Stasiun Kereta Api": "#2563eb",
  "Terminal / Transit": "#0d9488",
  "Terminal Antarkota": "#d97706",
  "Halte Bus / Feeder": "#7c3aed"
};

const DEFAULT_LOCATIONS = [
  {
    id: 1,
    nama: "Stasiun Surabaya Pasar Turi",
    kategori: "Stasiun Kereta Api",
    rute: "Koridor Utara Jawa / Komuter",
    alamat: "Jl. Semarang No. 1, Bubutan, Surabaya",
    status: "Aktif",
    latitude: -7.2427,
    longitude: 112.7314,
    keterangan: "Simpul utama perjalanan kereta api jarak jauh koridor utara."
  },
  {
    id: 2,
    nama: "Stasiun Surabaya Gubeng",
    kategori: "Stasiun Kereta Api",
    rute: "Koridor Timur–Selatan / Komuter",
    alamat: "Jl. Gubeng Masjid No. 1, Tambaksari, Surabaya",
    status: "Aktif",
    latitude: -7.2654,
    longitude: 112.7524,
    keterangan: "Stasiun penghubung jalur timur, selatan, dan komuter Surabaya."
  },
  {
    id: 3,
    nama: "Stasiun Wonokromo",
    kategori: "Stasiun Kereta Api",
    rute: "Komuter SBY–SDA–BGL",
    alamat: "Jl. Stasiun Wonokromo, Wonokromo, Surabaya",
    status: "Aktif",
    latitude: -7.2994,
    longitude: 112.7319,
    keterangan: "Titik transit kereta lokal menuju koridor selatan kota."
  },
  {
    id: 4,
    nama: "Terminal & Halte Intermoda Joyoboyo",
    kategori: "Terminal / Transit",
    rute: "Suroboyo Bus R1 / Feeder WiraWiri",
    alamat: "Jl. Joyoboyo, Wonokromo, Surabaya",
    status: "Aktif",
    latitude: -7.3029,
    longitude: 112.7361,
    keterangan: "Pusat integrasi feeder, bus kota, dan akses selatan Surabaya."
  },
  {
    id: 5,
    nama: "Terminal Purabaya (Bungurasih)",
    kategori: "Terminal Antarkota",
    rute: "AKAP & AKDP Jawa Timur",
    alamat: "Jl. Letjen Sutoyo, Waru, perbatasan Surabaya–Sidoarjo",
    status: "Aktif",
    latitude: -7.3458,
    longitude: 112.7219,
    keterangan: "Gerbang utama bus antarkota antarprovinsi di sisi selatan."
  }
];

function loadLocations() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return [...DEFAULT_LOCATIONS];
    }
  }
  return [...DEFAULT_LOCATIONS];
}

function saveLocations() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(locations));
}

let locations = loadLocations();

// Inisialisasi Peta Leaflet
const map = L.map("map", { center: INITIAL_CENTER, zoom: INITIAL_ZOOM });
L.control.scale({ metric: true, imperial: false, position: "bottomleft" }).addTo(map);

const esriLayer = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  { maxZoom: 19, attribution: "Tiles &copy; Esri" }
);

const osmLayer = L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }
);

esriLayer.addTo(map);
L.control.layers({ "Esri Street": esriLayer, "OpenStreetMap": osmLayer }).addTo(map);

const markersLayer = L.layerGroup().addTo(map);
const markerMap = {};

// Klik peta untuk isi koordinat ke form
map.on("click", (e) => {
  document.getElementById("field-lat").value = e.latlng.lat.toFixed(4);
  document.getElementById("field-lng").value = e.latlng.lng.toFixed(4);
});

function createIcon(kategori) {
  const color = CATEGORY_COLORS[kategori] || "#0369a1";
  return L.divIcon({
    className: "",
    html: `<div class="custom-pin" style="background:${color}"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -20]
  });
}

function getStatusClass(status) {
  if (status === "Aktif") return "status-aktif";
  if (status === "Dalam Renovasi") return "status-renovasi";
  return "status-nonaktif";
}

function updateStats() {
  document.getElementById("stat-total").textContent = locations.length;
  document.getElementById("stat-rail").textContent = locations.filter(
    (l) => l.kategori === "Stasiun Kereta Api"
  ).length;
  document.getElementById("stat-transit").textContent = locations.filter(
    (l) => l.kategori === "Terminal / Transit" || l.kategori === "Terminal Antarkota"
  ).length;
  document.getElementById("stat-active").textContent = locations.filter(
    (l) => l.status === "Aktif"
  ).length;
}

function renderAll() {
  const query = document.getElementById("search-input").value.trim().toLowerCase();
  const catFilter = document.getElementById("filter-kategori").value;
  const statusFilter = document.getElementById("filter-status").value;

  const filtered = locations.filter((loc) => {
    const matchText =
      loc.nama.toLowerCase().includes(query) ||
      loc.rute.toLowerCase().includes(query) ||
      loc.alamat.toLowerCase().includes(query);
    const matchCat = catFilter === "ALL" || loc.kategori === catFilter;
    const matchStatus = statusFilter === "ALL" || loc.status === statusFilter;
    return matchText && matchCat && matchStatus;
  });

  // Update Marker Peta
  markersLayer.clearLayers();
  Object.keys(markerMap).forEach((k) => delete markerMap[k]);

  // Update Tabel
  const tbody = document.getElementById("attribute-tbody");
  tbody.innerHTML = "";
  document.getElementById("table-count").textContent = filtered.length;

  filtered.forEach((loc) => {
    const popupHtml = `
      <div>
        <strong>${loc.nama}</strong><br/>
        <span><b>ID:</b> ${loc.id}</span><br/>
        <span><b>Kategori:</b> ${loc.kategori}</span><br/>
        <span><b>Rute:</b> ${loc.rute}</span><br/>
        <span><b>Alamat:</b> ${loc.alamat}</span><br/>
        <span><b>Status:</b> ${loc.status}</span><br/>
        <span><b>Koordinat:</b> ${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)}</span><br/>
        <p style="margin-top:4px">${loc.keterangan}</p>
      </div>
    `;

    const marker = L.marker([loc.latitude, loc.longitude], {
      icon: createIcon(loc.kategori)
    }).bindPopup(popupHtml);
    marker.addTo(markersLayer);
    markerMap[loc.id] = marker;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${loc.id}</td>
      <td><strong>${loc.nama}</strong></td>
      <td>${loc.kategori}</td>
      <td>${loc.rute}</td>
      <td>${loc.alamat}</td>
      <td><span class="status-pill ${getStatusClass(loc.status)}">${loc.status}</span></td>
      <td>${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)}</td>
      <td>${loc.keterangan}</td>
      <td>
        <div class="action-group">
          <button type="button" class="btn-sm secondary" onclick="focusLocation(${loc.id})">Peta</button>
          <button type="button" class="btn-sm" onclick="editLocation(${loc.id})">Edit</button>
          <button type="button" class="btn-sm danger" onclick="deleteLocation(${loc.id})">Hapus</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  updateStats();
}

window.focusLocation = function (id) {
  const loc = locations.find((item) => item.id === id);
  if (!loc || !markerMap[id]) return;
  map.setView([loc.latitude, loc.longitude], 15, { animate: true });
  markerMap[id].openPopup();
};

window.editLocation = function (id) {
  const loc = locations.find((item) => item.id === id);
  if (!loc) return;
  document.getElementById("field-id").value = loc.id;
  document.getElementById("field-nama").value = loc.nama;
  document.getElementById("field-kategori").value = loc.kategori;
  document.getElementById("field-status").value = loc.status;
  document.getElementById("field-rute").value = loc.rute;
  document.getElementById("field-alamat").value = loc.alamat;
  document.getElementById("field-lat").value = loc.latitude;
  document.getElementById("field-lng").value = loc.longitude;
  document.getElementById("field-keterangan").value = loc.keterangan;

  document.getElementById("form-title").textContent = "Edit Data Atribut Lokasi";
  document.getElementById("form-mode-badge").textContent = "Update";
  document.getElementById("btn-submit").textContent = "Update Data";
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.deleteLocation = function (id) {
  if (!confirm("Yakin ingin menghapus data lokasi ini?")) return;
  locations = locations.filter((item) => item.id !== id);
  saveLocations();
  renderAll();
};

function resetForm() {
  document.getElementById("attribute-form").reset();
  document.getElementById("field-id").value = "";
  document.getElementById("form-title").textContent = "Tambah Data Lokasi Baru";
  document.getElementById("form-mode-badge").textContent = "Create";
  document.getElementById("btn-submit").textContent = "Simpan Data";
}

document.getElementById("attribute-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const idVal = document.getElementById("field-id").value;
  const nama = document.getElementById("field-nama").value.trim();
  const kategori = document.getElementById("field-kategori").value;
  const status = document.getElementById("field-status").value;
  const rute = document.getElementById("field-rute").value.trim();
  const alamat = document.getElementById("field-alamat").value.trim();
  const latitude = parseFloat(document.getElementById("field-lat").value);
  const longitude = parseFloat(document.getElementById("field-lng").value);
  const keterangan = document.getElementById("field-keterangan").value.trim() || "-";

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return;

  if (idVal) {
    const idNum = Number(idVal);
    locations = locations.map((loc) =>
      loc.id === idNum
        ? { id: idNum, nama, kategori, rute, alamat, status, latitude, longitude, keterangan }
        : loc
    );
  } else {
    const maxId = locations.reduce((max, loc) => (loc.id > max ? loc.id : max), 0);
    locations.push({
      id: maxId + 1,
      nama,
      kategori,
      rute,
      alamat,
      status,
      latitude,
      longitude,
      keterangan
    });
  }

  saveLocations();
  resetForm();
  renderAll();
});

document.getElementById("btn-cancel").addEventListener("click", resetForm);
document.getElementById("search-input").addEventListener("input", renderAll);
document.getElementById("filter-kategori").addEventListener("change", renderAll);
document.getElementById("filter-status").addEventListener("change", renderAll);

document.getElementById("btn-reset-data").addEventListener("click", () => {
  if (!confirm("Kembalikan data ke 5 lokasi transportasi awal?")) return;
  locations = [...DEFAULT_LOCATIONS];
  saveLocations();
  resetForm();
  renderAll();
});

document.getElementById("btn-export-json").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(locations, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "data_atribut_transportasi_surabaya.json";
  link.click();
});

renderAll();
