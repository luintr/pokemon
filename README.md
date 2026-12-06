# pokemon

Pokédex viết bằng Next.js 14 (App Router).

- Trang chính: `src/modules/HomeModule`
- API nội bộ (gọi PokeAPI, gộp dữ liệu, cache): `src/app/api/*`, logic ở `src/lib/pokeapi.ts`
  - `GET /api/pokemon/:id`: chi tiết một Pokémon (pokemon + species + evolution)
  - `GET /api/pokemon`: `{ total }`
  - `GET /api/search?q=name`: `{ id }`

Chạy local: `npm install` rồi `npm run dev` (http://localhost:3000).

Deploy: import repo vào Vercel, giữ cấu hình mặc định. Không cần biến môi trường
(tuỳ chọn `POKEAPI_BASE_URL` nếu muốn trỏ sang mirror khác của PokeAPI).
