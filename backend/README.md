# Pokemon API Proxy (Backend)

Backend FastAPI proxy cho PokeAPI. Gọi API qua backend thay vì gọi trực tiếp `pokeapi.co`.

## Cài đặt

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Chạy

**Cách 1 – Chạy cả FE + BE từ thư mục gốc (khuyến nghị):**

```bash
# Từ thư mục gốc pokemon/
yarn dev
```

Sẽ chạy đồng thời Next.js (port 3000) và backend (port 8000).

**Cách 2 – Chỉ chạy backend:**

```bash
cd backend
source venv/bin/activate   # Windows: venv\Scripts\activate
uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## Cách dùng từ frontend

Backend proxy mọi request từ `/api/v2/*` sang `https://pokeapi.co/api/v2/*`.

Trong project Next.js, tạo hoặc sửa file `.env.local`:

```env
# Gọi qua backend proxy (khi backend đang chạy)
API_BASE_URL=http://localhost:8000/api/v2

# Hoặc bỏ dòng trên / comment để gọi trực tiếp PokeAPI
# API_BASE_URL=https://pokeapi.co/api/v2
```

`src/api/base.ts` đã dùng `process.env.API_BASE_URL`, nên chỉ cần set biến môi trường là frontend sẽ gọi qua backend.

## Endpoints (proxy)

- `GET /api/v2/pokemon` – list pokemon
- `GET /api/v2/pokemon/{id}` – chi tiết pokemon
- `GET /api/v2/pokemon-species` – list species
- `GET /api/v2/pokemon-species/{id}` – chi tiết species
- `GET /api/v2/generation` – list generation
- `GET /api/v2/generation/{id}` – chi tiết generation
- `GET /api/v2/evolution-chain/{id}` – evolution chain
- …và mọi endpoint khác của PokeAPI đều được proxy qua `/api/v2/{path}`
