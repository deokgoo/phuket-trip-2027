// ============================================================
//  app.js — data.js(TRIP)를 읽어 화면을 그리는 렌더러
//  데이터 수정은 data.js에서만. 이 파일은 손대지 않아도 됩니다.
// ============================================================

const $ = (sel) => document.querySelector(sel);

// 장소 type별 마커 색상
const TYPE_COLORS = {
  transport: "#64748b", hotel: "#3b82f6", beach: "#06b6d4", temple: "#a855f7",
  view: "#f59e0b", town: "#ec4899", bay: "#14b8a6", island: "#22c55e",
  food: "#ef4444", shop: "#eab308",
};
const TYPE_LABELS = {
  transport: "교통", hotel: "숙소", beach: "해변", temple: "사원", view: "전망",
  town: "타운", bay: "만/바다", island: "섬", food: "음식", shop: "쇼핑",
};
// 날짜별 동선 색상
const DAY_COLORS = ["#0ea5e9", "#f97316", "#10b981", "#8b5cf6", "#ef4444"];

// id → place 조회용
const placeById = {};
TRIP.places.forEach((p) => (placeById[p.id] = p));

// ---------- Hero ----------
function renderHero() {
  $("#trip-title").textContent = TRIP.meta.title;
  $("#trip-subtitle").textContent = TRIP.meta.subtitle;
  const badges = [TRIP.meta.travelers, TRIP.meta.base, TRIP.meta.weather];
  $("#trip-badges").innerHTML = badges.map((b) => `<span class="badge">${b}</span>`).join("");
}

// ---------- 개요 ----------
function renderOverview() {
  const flightRows = TRIP.flights
    .map(
      (f) => `<tr>
        <td><strong>${f.label}</strong><br><span style="color:var(--muted);font-size:.8rem">${f.date}</span></td>
        <td><strong>${f.flight}</strong></td>
        <td>${f.route}</td>
        <td style="color:var(--muted)">${f.note}</td>
      </tr>`
    )
    .join("");

  const areaCards = TRIP.areas
    .map((a) => `<div class="card"><h3 style="font-size:1rem;margin-bottom:6px">${a.name}</h3><p style="font-size:.88rem;color:var(--muted)">${a.desc}</p></div>`)
    .join("");

  $("#overview-content").innerHTML = `
    <div class="card">
      <h3 style="font-size:1.05rem;margin-bottom:12px">✈️ 항공편</h3>
      <table><thead><tr><th>구분</th><th>편명</th><th>경로</th><th>비고</th></tr></thead><tbody>${flightRows}</tbody></table>
    </div>
    <h3 style="font-size:1.05rem;margin:20px 0 12px">🗺️ 지역 가이드</h3>
    <div class="grid">${areaCards}</div>
  `;
}

// ---------- 일정 ----------
function renderDays() {
  const html = TRIP.days
    .map((d) => {
      const items = d.items
        .map(
          (it) => `<div class="tl-item">
            <div class="tl-time">${it.time}</div>
            <div class="tl-body">
              <div class="tl-title">${it.title}</div>
              ${it.desc ? `<div class="tl-desc">${it.desc}</div>` : ""}
            </div>
          </div>`
        )
        .join("");
      const notes = d.notes ? `<ul class="day-notes">${d.notes.map((n) => `<li>${n}</li>`).join("")}</ul>` : "";
      const alt = d.alt
        ? `<div class="alt-box"><h4>${d.alt.title}</h4>${d.alt.items.map((it) => `<div class="tl-item"><div class="tl-time">${it.time}</div><div class="tl-body"><div class="tl-title">${it.title}</div></div></div>`).join("")}</div>`
        : "";
      return `<div class="day-card" id="${d.id}">
        <div class="day-head">
          <span class="day-num">DAY ${d.num}</span>
          <h3>${d.title}</h3>
          <span class="day-date">${d.date}</span>
          <span class="day-theme">${d.theme}</span>
        </div>
        <p class="day-summary">${d.summary}</p>
        <div class="timeline">${items}</div>
        ${alt}
        ${notes}
      </div>`;
    })
    .join("");
  $("#days-content").innerHTML = html;
}

// ---------- 지도 ----------
let map, routeLayer;
function initMap() {
  map = L.map("map").setView([7.95, 98.35], 10);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  routeLayer = L.layerGroup().addTo(map);

  // 탭 생성
  const tabs = ["전체", ...TRIP.days.map((d) => `DAY ${d.num}`)];
  $("#map-tabs").innerHTML = tabs
    .map((t, i) => `<button class="map-tab ${i === 0 ? "active" : ""}" data-idx="${i}">${t}</button>`)
    .join("");
  document.querySelectorAll(".map-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".map-tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      drawRoute(parseInt(btn.dataset.idx, 10));
    });
  });

  // 범례
  const legend = Object.entries(TYPE_COLORS)
    .map(([t, c]) => `<span><span class="legend-dot" style="background:${c}"></span>${TYPE_LABELS[t]}</span>`)
    .join("");
  $("#map-legend").innerHTML = legend;

  drawRoute(0); // 기본: 전체
}

function drawRoute(idx) {
  routeLayer.clearLayers();
  const bounds = [];

  if (idx === 0) {
    // 전체: 모든 날짜 동선을 서로 다른 색으로
    TRIP.days.forEach((d, di) => {
      const pts = d.route.map((id) => [placeById[id].lat, placeById[id].lng]);
      L.polyline(pts, { color: DAY_COLORS[di % DAY_COLORS.length], weight: 3, opacity: 0.7 }).addTo(routeLayer);
      pts.forEach((p) => bounds.push(p));
    });
    addAllPlaceMarkers();
  } else {
    const d = TRIP.days[idx - 1];
    const color = DAY_COLORS[(idx - 1) % DAY_COLORS.length];
    const pts = d.route.map((id) => [placeById[id].lat, placeById[id].lng]);
    L.polyline(pts, { color, weight: 4 }).addTo(routeLayer);
    pts.forEach((p) => bounds.push(p));

    // 번호 마커 (첫 등장 기준)
    const seen = new Set();
    let n = 0;
    d.route.forEach((id) => {
      if (seen.has(id)) return;
      seen.add(id);
      n++;
      const p = placeById[id];
      L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: "", html: `<div class="num-marker" style="background:${color}">${n}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }),
      })
        .bindPopup(`<strong>${n}. ${p.name}</strong><br>${p.area}`)
        .addTo(routeLayer);
    });
  }

  if (bounds.length) map.fitBounds(bounds, { padding: [40, 40] });
}

function addAllPlaceMarkers() {
  TRIP.places.forEach((p) => {
    L.circleMarker([p.lat, p.lng], {
      radius: 6, color: "#fff", weight: 2, fillColor: TYPE_COLORS[p.type] || "#888", fillOpacity: 1,
    })
      .bindPopup(`<strong>${p.name}</strong><br>${p.area} · ${TYPE_LABELS[p.type] || p.type}`)
      .addTo(routeLayer);
  });
}

// ---------- 맛집 ----------
function renderFood() {
  const rows = TRIP.restaurants
    .map(
      (r) => `<tr>
        <td><strong>${r.name}</strong></td>
        <td>${r.area}</td>
        <td>${r.food}</td>
        <td style="color:var(--muted)">${r.note}</td>
        <td><span class="pill info">Day ${r.day}</span></td>
      </tr>`
    )
    .join("");
  $("#food-content").innerHTML = `<table><thead><tr><th>식당</th><th>지역</th><th>음식</th><th>설명</th><th>일정</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// ---------- 투어 ----------
function renderTours() {
  const rows = TRIP.tours
    .map((t) => {
      const isMust = t.book.includes("필수");
      return `<tr>
        <td><strong>${t.name}</strong><br><span style="color:var(--muted);font-size:.8rem">${t.when}</span></td>
        <td><span class="pill ${isMust ? "must" : "rec"}">${t.book}</span></td>
        <td>${t.price}</td>
        <td style="color:var(--muted)">${t.desc}${t.why ? `<br>↳ ${t.why}` : ""}</td>
      </tr>`;
    })
    .join("");
  $("#tours-content").innerHTML = `<table><thead><tr><th>투어/예약</th><th>예약</th><th>가격</th><th>설명</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// ---------- 교통 ----------
function renderTransport() {
  const rows = TRIP.transport
    .map(
      (t) => `<tr>
        <td><strong>${t.route}</strong></td>
        <td>${t.time}</td>
        <td style="color:var(--muted)">${t.options}</td>
      </tr>`
    )
    .join("");
  $("#transport-content").innerHTML = `<table><thead><tr><th>구간</th><th>소요</th><th>수단</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// ---------- 숙소 ----------
function renderHotels() {
  const cards = TRIP.hotels
    .map(
      (h) => `<div class="card">
        <h3 style="font-size:1rem">${h.name} ${h.area ? `<span style="color:var(--muted);font-weight:400;font-size:.8rem">· ${h.area}</span>` : ""}</h3>
        <p style="font-size:.88rem;color:var(--muted);margin-top:4px">${h.note}</p>
      </div>`
    )
    .join("");
  $("#hotels-content").innerHTML = `<div class="grid">${cards}</div>`;
}

// ---------- 체크리스트 ----------
function renderChecklist() {
  $("#checklist-content").innerHTML = `<div class="check-list">${TRIP.checklist.map((c) => `<div class="check-item">${c}</div>`).join("")}</div>`;
}

// ---------- Nav 활성 표시 ----------
function initNavHighlight() {
  const sections = document.querySelectorAll(".section");
  const links = document.querySelectorAll(".nav a");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  sections.forEach((s) => observer.observe(s));
}

// ---------- 실행 ----------
renderHero();
renderOverview();
renderDays();
renderFood();
renderTours();
renderTransport();
renderHotels();
renderChecklist();
initMap();
initNavHighlight();
$("#footer-updated").textContent = `최종 수정: ${TRIP.meta.updated}`;