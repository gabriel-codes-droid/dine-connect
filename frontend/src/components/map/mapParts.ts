import L from 'leaflet';

export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_CREDIT =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const restaurantIcon = L.divIcon({
  className: '',
  html: '<svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 43C17 43 32 27.5 32 16A15 15 0 1 0 2 16C2 27.5 17 43 17 43Z" fill="#8A2F61" stroke="#fff" stroke-width="2"/><path d="M12 9v5a2.5 2.5 0 0 0 5 0V9M14.5 9v14M21.5 23V9c-2 1.5-2.5 4-2.5 7h2.5" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  iconSize: [34, 44],
  iconAnchor: [17, 43],
  popupAnchor: [0, -40],
});

export const youIcon = L.divIcon({
  className: '',
  html: '<span style="display:block;width:20px;height:20px;border-radius:50%;background:#3E7C86;border:3px solid #fff;box-shadow:0 0 0 7px rgba(62,124,134,.28)"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});
