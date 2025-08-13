// Simple Interactive Weather Dashboard (POC)
// Data via Open‑Meteo (no API key). GitHub Pages friendly.
const regions = [
  { id: "la-basin", name: "LA Basin", lat: 34.05, lon: -118.24, note: "Downtown LA representative point." },
  { id: "inland-empire", name: "Inland Empire", lat: 34.096, lon: -117.719, note: "Pomona/IE representative." },
  { id: "san-diego", name: "San Diego", lat: 32.7157, lon: -117.1611, note: "San Diego urban core." },
  { id: "ventura", name: "Ventura", lat: 34.2805, lon: -119.294, note: "Ventura/Oxnard coast." },
  { id: "high-desert", name: "High Desert (Victorville)", lat: 34.5361, lon: -117.2912, note: "Mojave adjacent." },
  { id: "bakersfield", name: "Bakersfield", lat: 35.3733, lon: -119.0187, note: "Southern Central Valley." },
];

const $ = (sel) => document.querySelector(sel);
const regionSelect = $("#regionSelect");
const unitsToggle = $("#unitsToggle");
const updatedTs = $("#updatedTs");
const currentDiv = $("#current");
const dailyDiv = $("#daily");
const riskGrid = $("#riskGrid");
const useLocationBtn = $("#useLocationBtn");

regions.forEach(r => {
  const opt = document.createElement('option');
  opt.value = r.id;
  opt.textContent = r.name;
  regionSelect.appendChild(opt);
});

let map, marker, hourlyChart;
initMap();

regionSelect.addEventListener('change', () => loadForRegion(regionSelect.value));
unitsToggle.addEventListener('change', () => loadForRegion(regionSelect.value));

useLocationBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    alert('Geolocation not supported by your browser.');
    return;
  }
  useLocationBtn.disabled = true;
  navigator.geolocation.getCurrentPosition(
    pos => {
      useLocationBtn.disabled = false;
      const { latitude, longitude } = pos.coords;
      loadWeather(latitude, longitude, 'My Location');
      updateMap(latitude, longitude);
    },
    err => {
      useLocationBtn.disabled = false;
      alert('Unable to retrieve your location.');
    }
  );
});

// Default region
loadForRegion(regions[0].id);

function loadForRegion(regionId){
  const r = regions.find(x=>x.id===regionId);
  if(!r) return;
  loadWeather(r.lat, r.lon, r.name, r.note);
  updateMap(r.lat, r.lon, r.name);
}

function initMap(){
  map = L.map('map').setView([34.05, -118.24], 8);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  marker = L.marker([34.05, -118.24]).addTo(map);
}

function updateMap(lat, lon, label='Selected Region'){
  map.setView([lat, lon], 8);
  marker.setLatLng([lat, lon]);
  marker.bindPopup(label).openPopup();
}

async function loadWeather(lat, lon, label='Selected Region', note=''){
  const isUS = unitsToggle.value==='us';
  const tempUnit = isUS ? 'fahrenheit' : 'celsius';
  const windUnit = isUS ? 'mph' : 'kmh';

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: lat, longitude: lon, timezone: 'auto',
    current_weather: true,
    hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,uv_index',
    daily: 'temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_sum,wind_speed_10m_max',
    temperature_unit: tempUnit, wind_speed_unit: windUnit, forecast_days: 7
  }).toString();

  updatedTs.textContent = 'Loading…';
  const res = await fetch(url.toString());
  const data = await res.json();
  updatedTs.textContent = 'Updated ' + new Date().toLocaleString();

  renderCurrent(data, label, note, isUS);
  renderHourlyChart(data, isUS);
  renderDaily(data, isUS);
  renderRisk(data, isUS);
}

function renderCurrent(data, label, note, isUS){
  const cw = data.current_weather;
  const units = data.hourly_units || {};
  const nowIdx = nearestIndex(data.hourly.time, cw.time);
  const rh = data.hourly.relative_humidity_2m[nowIdx];
  const uv = data.hourly.uv_index[nowIdx];
  currentDiv.innerHTML = `
    <div class="metric">
      <h4>Region</h4>
      <div class="val">${label}</div>
      ${note ? `<div class="fineprint">${note}</div>` : ''}
    </div>
    <div class="metric">
      <h4>Temp</h4>
      <div class="val">${Math.round(cw.temperature)}°</div>
      <div class="fineprint">Feels not provided by API</div>
    </div>
    <div class="metric">
      <h4>Wind</h4>
      <div class="val">${Math.round(cw.windspeed)} ${units.wind_speed_10m || ''}</div>
      <div class="fineprint">Dir ${cw.winddirection}°</div>
    </div>
    <div class="metric">
      <h4>Humidity</h4>
      <div class="val">${rh}%</div>
      <div class="fineprint">UV ~ ${uv ?? '—'}</div>
    </div>
  `;
}

function renderHourlyChart(data, isUS){
  const times = data.hourly.time.map(t=>new Date(t));
  const now = new Date(data.current_weather.time);
  const startIdx = nearestIndex(data.hourly.time, now.toISOString().slice(0,13)+':00');
  const endIdx = Math.min(startIdx + 24, data.hourly.time.length);

  const labels = data.hourly.time.slice(startIdx, endIdx).map(t=>{
    const d=new Date(t); return d.toLocaleTimeString([], {hour:'numeric'});
  });
  const temps = data.hourly.temperature_2m.slice(startIdx, endIdx);
  const wind = data.hourly.wind_speed_10m.slice(startIdx, endIdx);
  const precip = data.hourly.precipitation_probability.slice(startIdx, endIdx);

  const ctx = document.getElementById('hourlyChart');
  if(hourlyChart) hourlyChart.destroy();
  hourlyChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Temp', data: temps, yAxisID: 'y1' },
        { label: 'Wind', data: wind, yAxisID: 'y2' },
        { label: 'Precip %', data: precip, yAxisID: 'y3' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        y1: { type: 'linear', position: 'left', title: { display: true, text: isUS?'°F':'°C' } },
        y2: { type: 'linear', position: 'right', title: { display: true, text: isUS?'mph':'km/h' }, grid: { drawOnChartArea:false } },
        y3: { type: 'linear', position: 'right', display: false }
      },
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

function renderDaily(data, isUS){
  const days = data.daily.time.map((t,i)=>({
    date: new Date(t),
    tmax: data.daily.temperature_2m_max[i],
    tmin: data.daily.temperature_2m_min[i],
    uv: data.daily.uv_index_max[i],
    precip: data.daily.precipitation_sum[i],
    windmax: data.daily.wind_speed_10m_max[i]
  }));
  dailyDiv.innerHTML = days.map(d=>{
    const label = d.date.toLocaleDateString([], {weekday:'short', month:'short', day:'numeric'});
    const badge = riskBadge(d);
    return `<div class="day">
      <div class="date">${label}</div>
      <div><strong>${Math.round(d.tmax)}°</strong> / ${Math.round(d.tmin)}°</div>
      <div class="fineprint">UV ${Math.round(d.uv ?? 0)} • Wind ${Math.round(d.windmax)}</div>
      <div class="fineprint">Precip ${Math.round(d.precip ?? 0)} mm</div>
      ${badge}
    </div>`;
  }).join('');
}

function riskBadge(d){
  const heat = d.tmax;
  const wind = d.windmax || 0;
  const uv = d.uv || 0;
  let riskScore = 0;
  // Simple heuristic — customize for your org:
  if(heat >= 95) riskScore += 2;
  else if(heat >= 88) riskScore += 1;
  if(wind >= 25) riskScore += 2;
  else if(wind >= 15) riskScore += 1;
  if(uv >= 8) riskScore += 1;
  const level = Math.min(4, riskScore);
  const label = ['Low','Low+','Moderate','High','Very High'][level];
  const cls = ['good','good','warn','warn','risk'][level];
  return `<div class="badge ${cls}">${label}</div>`;
}

function renderRisk(data, isUS){
  // Build a 5-cell band based on max of the next 7 days
  const tmax = Math.max(...data.daily.temperature_2m_max);
  const windmax = Math.max(...data.daily.wind_speed_10m_max);
  const uvmax = Math.max(...data.daily.uv_index_max);
  const precip = data.daily.precipitation_sum.reduce((a,b)=>a+b,0);

  const cells = [
    {label:'Heat', level: band(tmax, [80,88,95])},
    {label:'Wind', level: band(windmax, [10,15,25])},
    {label:'UV', level: band(uvmax, [5,8,10])},
    {label:'Precip (sum)', level: band(precip, [1,10,25], true)},
    {label:'Composite', level: compositeLevel(tmax, windmax, uvmax, precip)}
  ];
  riskGrid.innerHTML = cells.map(c=>`<div class="risk-cell risk-${c.level}">${c.label}</div>`).join('');
}

function band(val, th=[1,2,3], invert=false){
  // returns 0..4 (low..very high). invert for where more is safer.
  let level = 0;
  if(!invert){
    if(val>=th[2]) level=4;
    else if(val>=th[1]) level=3;
    else if(val>=th[0]) level=2;
    else level=1;
  }else{
    // Precip: more rain can reduce some risks
    if(val>=th[2]) level=1;
    else if(val>=th[1]) level=2;
    else if(val>=th[0]) level=3;
    else level=4;
  }
  return level;
}

function compositeLevel(t,w,u,p){
  // naive composite
  const l1 = band(t,[80,88,95]);
  const l2 = band(w,[10,15,25]);
  const l3 = band(u,[5,8,10]);
  const l4 = band(p,[1,10,25], true);
  const avg = Math.round((l1+l2+l3+l4)/4);
  return Math.max(1, Math.min(4, avg));
}

function nearestIndex(timeArrISO, targetISO){
  // Find index of the hour closest to target time
  const t = new Date(targetISO).getTime();
  let best=0, bestDiff=Infinity;
  for(let i=0;i<timeArrISO.length;i++){
    const diff = Math.abs(new Date(timeArrISO[i]).getTime() - t);
    if(diff<bestDiff){ best=i; bestDiff=diff; }
  }
  return best;
}
