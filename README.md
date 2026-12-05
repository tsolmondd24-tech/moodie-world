# MOODIE WORLD

Сэтгэлээ бичиж, mood-оо тэмдэглэж, AI найзтайгаа ярилцаж, өөрийн баатар, өрөөгөө хөгжүүлдэг жижигхэн виртуал ертөнц.

**Stack:** Python 3.9+ · Flask · SQLAlchemy · SQLite (local) / PostgreSQL (production) · HTML/CSS/JavaScript · SVG art engine · OpenAI-compatible AI API.

---

## 1. Юу ажилладаг вэ

| Хэсэг | Боломж |
| --- | --- |
| Home | Minimalist hero, **GAME** товч (шууд Diary руу), theme танилцуулга, бүртгэл/нэвтрэх |
| Diary | 9 mood, гарчиг, том бичвэр, зураг (5MB хүртэл), sticker, хадгалах/засах/устгах, огноо болон бичвэрээр хайх |
| Coin system | Mood +5/өдөр, Diary +20/өдөр, 3 өдрийн дараалал +15, 7 болон түүнээс хойш 7 хоног тутам +50. Бүгд сервер дээр, давхардсан урамшуулал олгохгүй |
| Avatar | Баатар, үс, нүд, хувцас, гутал, малгай, цүнх, аксессуар — 8 slot, зөвхөн эзэмшсэн зүйл |
| Shop | 9 ангилал, 4 theme × 51 бараа (нийт 204), сервер дээр үнэ/зоос шалгах, Inventory |
| My Room | Theme бүрийн өрөө, тавилга чирж байрлуулах, хадгалах |
| Let It Out | AI чат, түүх хадгалах, цэвэрлэх, diary руу хадгалах, crisis guard, offline fallback |
| Mood Calendar | Сарын grid, mood emoji, өдрийн diary, 7 хоног/сарын статистик, mood distribution |
| Settings | 4 theme, профайл, нууц үг, нууцлал, JSON export, diary устгах, бүртгэл устгах |
| Security | PBKDF2 password hash, CSRF, ORM (SQL injection-оос хамгаална), server-side validation, private media, security headers, per-user isolation |

> Theme солиход зөвхөн background биш — товч, карт, баатар, хувцас, аксессуар, өрөө, дэлгүүр бүгд өөрчлөгдөнө. Сонголт `users.theme` баганад хадгалагдана.

---

## 2. Локал ажиллуулах

```bash
cd moodie_world          # энэ project folder
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# .env дотор SECRET_KEY-гээ солино (доорх командаар үүсгэж болно)
python -c "import secrets; print(secrets.token_hex(32))"

python app.py
```

Нээх хаяг: **http://127.0.0.1:5001**

- Эхний зочлолтоор `instance/moodie.db` (SQLite) автоматаар үүсч, хүснэгтүүд бэлэн болно.
- Бүртгүүлэхэд **100 зоос** бэлэглэгдэнэ.
- `Ctrl + C` — серверийг зогсооно.

### AI (LET IT OUT) холбох

AI түлхүүр зөвхөн серверийн environment variable-д байна. Browser руу хэзээ ч явахгүй.

`.env`:

```env
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

OpenAI-compatible endpoint ашигладаг тул өөр provider-ийн base URL, model-оор сольж болно (жишээ нь Z.ai: `OPENAI_BASE_URL=https://api.z.ai/api/paas/v4`, `OPENAI_MODEL=glm-4.5`).

Түлхүүр байхгүй эсвэл API алдаа гарвал сайт унахгүй — LET IT OUT богино, дэмжлэгтэй offline хариулт өгч, UI дээр «AI холболт идэвхгүй» гэж тэмдэглэнэ. Бодит AI хариулт авахын тулд түлхүүр заавал тохируулна.

---

## 3. Render дээр deploy хийх (Монгол алхам алхмаар)

### 3.1. GitHub руу оруулах

```bash
git init
git add .
git commit -m "MOODIE WORLD"
git branch -M main
git remote add origin https://github.com/<username>/moodie-world.git
git push -u origin main
```

`.env`, `instance/`, `.venv/` нь `.gitignore`-д байгаа тул commit болохгүй. **AI түлхүүр, SECRET_KEY-г хэзээ ч GitHub руу бүү push хий.**

### 3.2. Render дээр project үүсгэх

1. [render.com](https://render.com) → GitHub-оор нэвтэрнэ.
2. **New +** → **Blueprint** сонгоод GitHub repo-гоо холбоно. `render.yaml` автоматаар уншигдана.
   - Эсвэл **New +** → **Web Service** → repo сонгоод:
     - **Runtime:** Python 3
     - **Build Command:** `pip install -r requirements.txt`
     - **Start Command:** `gunicorn app:app --workers 2 --threads 4 --timeout 90`
     - **Health Check Path:** `/`
3. **PostgreSQL** үүсгэнэ: **New +** → **Postgres** → Free plan. Үүссэний дараа **Internal Database URL**-ийг хуулна.
4. Web Service → **Environment** хэсэгт дараах утгуудыг оруулна:

| Key | Value |
| --- | --- |
| `SECRET_KEY` | `python -c "import secrets; print(secrets.token_hex(32))"`-оор үүсгэсэн урт утга |
| `DATABASE_URL` | Postgres-ийн **Internal Database URL** |
| `FLASK_ENV` | `production` |
| `OPENAI_API_KEY` | AI түлхүүр (зөвхөн серверт) |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` (эсвэл provider-ийн URL) |
| `OPENAI_MODEL` | `gpt-4o-mini` (эсвэл provider-ийн model) |
| `PYTHON_VERSION` | `3.11.9` |

> `render.yaml` ашиглавал `SECRET_KEY` автоматаар үүсч, `DATABASE_URL` нь Postgres-оос шууд холбогдоно. Зөвхөн `OPENAI_API_KEY`-г гараар оруулна.

5. **Deploy** дарна. Эхний deploy 3–6 минут болно. `Live` болсны дараа `https://moodie-world-xxxx.onrender.com` хаягаар нээгдэнэ.
6. Бүртгүүлж, diary бичиж, mood сонгож, дэлгүүрээс худалдан авалт хийж шалгана.

### 3.3. Дараагийн шинэчлэлт

`main` branch руу push хийх бүрт Render автоматаар дахин deploy хийнэ. Database migration шаардлагагүй — шинэ хүснэгтүүд boot үед `db.create_all()`-аар үүснэ.

### 3.4. Анхаарах зүйлс

- **SECRET_KEY заавал.** `FLASK_ENV=production` үед SECRET_KEY байхгүй бол app зориуд ажиллахгүй (session/CSRF хамгаалалтын шаардлага).
- **Render Free Postgres 30 хоногийн дараа хугацаа дуусдаг.** Урт хугацаанд ашиглах бол төлбөртэй plan руу шилжүүлэх эсвэл гадаад Postgres (Neon, Supabase) ашиглана.
- **Зураг DB-д хадгалагдана** (`diary_images` хүснэгт, JPEG болгож 1600px хүртэл багасгана). Render-ийн ephemeral диск шаардлагагүй, deploy дараа ч зураг алдагдахгүй.
- Free web service 15 минут идэвхгүй бол унтарч, дараагийн хүсэлтэд 30–60 сек cold start хийж болно.
- Custom domain: Render → Settings → Custom Domain.

### 3.5. Локал дээр production горим шалгах

```bash
FLASK_ENV=production SECRET_KEY=test-secret DATABASE_URL=sqlite:///instance/prod.db \
  .venv/bin/gunicorn app:app --workers 2 --threads 4 --timeout 90
```

---

## 4. Файлын бүтэц

```
app.py                  Flask app, models, routes, coin engine, security
catalog.py              4 theme, mood, sticker, 204 барааны catalog (SVG art descriptor)
ai_service.py           AI API интеграци, system prompt, crisis guard, offline fallback
requirements.txt
render.yaml             Render blueprint (web + Postgres)
Procfile
.env.example
README.md

templates/
  base.html             Header, nav, coin pill, toast, JSON data islands
  index.html            Home + GAME
  diary.html            Diary editor + AVATAR / LET IT OUT
  mood_calendar.html
  avatar.html
  shop.html
  room.html
  ai_chat.html
  settings.html
  login.html  register.html  error.html

static/css/
  main.css  themes.css  diary.css  calendar.css
  avatar.css  shop.css  room.css  chat.css  settings.css

static/js/
  art.js                SVG character / item / room renderer
  main.js               API helper, toast, coin animation, confirm modal
  theme.js  diary.js  avatar.js  shop.js  room.js  chat.js  settings.js

static/assets/icons/favicon.svg
instance/moodie.db      Локал SQLite (gitignored)
```

Зургийн asset-ууд (баатар, хувцас, тавилга) нь **кодоор үүсдэг SVG** — `catalog.py` дахь `art` descriptor-оос `static/js/art.js` зурдаг. Ингэснээр theme бүрт өнгө, хэлбэр зөв өөрчлөгдөж, binary PNG файлгүйгээр бүх 204 бараа ажиллана.

---

## 5. Зоосны дүрэм (сервер)

| Үйлдэл | Зоос | Хязгаар |
| --- | --- | --- |
| Өдрийн mood | +5 | Өдөрт нэг (`mood:<date>` unique key) |
| Diary хадгалах | +20 | Өдөрт нэг (`diary:<date>`) |
| 3, 6, 9… өдрийн дараалал | +15 | Тухайн өдөрт нэг |
| 7, 14, 21… өдрийн дараалал | +50 | Тухайн өдөрт нэг |
| Бүртгэлийн бонус | +100 | Нэг удаа |

Бүх тооцоо `CoinTransaction` хүснэгтийн unique `award_key`-ээр хамгаалагдсан тул API-г давтан дуудахад зоос дахин олгогдохгүй. Худалдан авалт нь `(user_id, item_id)` unique хязгаарлалттай.

## 6. Нууцлал ба хамгаалалт

- Нууц үг: PBKDF2-SHA256, 600 000 iteration (scrypt дэмждэггүй Python build дээр ч ажиллана).
- CSRF: бүх POST/DELETE хүсэлтэд token (form + `X-CSRFToken` header).
- XSS: Jinja autoescape; JS-д `textContent`/escape.
- SQL injection: SQLAlchemy ORM, bound parameters.
- Зураг: MIME болон бодит агуулгыг Pillow-оор шалгаж, дахин encode хийнэ; 5MB хязгаар.
- Media: зөвхөн эзэмшигч `login_required`-ээр харна, `Cache-Control: private`.
- Headers: CSP, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy.
- Session cookie: HttpOnly, SameSite=Lax, production-д Secure.
- Хэрэглэгч бүрийн diary, mood, coin, avatar, inventory, room, chat нь `user_id`-аар тусгаарлагдана.

## 7. Алдаа шийдвэрлэх

| Шинж тэмдэг | Шалтгаан / шийдэл |
| --- | --- |
| `SECRET_KEY environment variable is required` | Render → Environment дээр `SECRET_KEY` нэмнэ |
| AI хариулт «AI холболт идэвхгүй» | `OPENAI_API_KEY` (болон base URL/model) тохируулаагүй эсвэл API алдаа |
| `psycopg2` алдаа | Postgres URL `postgres://` эсвэл `postgresql://` байх ёстой (хоёуланг нь дэмжинэ) |
| 500 алдаа эхний deploy дээр | Build log болон `DATABASE_URL`-ийг шалгана; app boot үед хүснэгт үүсгэхийг 6 удаа дахин оролддог |
| Зоос нэмэгдэхгүй | Тухайн өдрийн урамшууллыг аль хэдийн авсан эсэхээ шалгана (нэг өдөрт нэг удаа) |
| Зураг харагдахгүй | 5MB-аас бага, PNG/JPG/WEBP/GIF эсэхийг шалгана |

---

**MOODIE WORLD** — сэтгэлээ бичих, ойлгох, хамтдаа өсөх жижигхэн ертөнц.
# moodie-world
# moodie-world
