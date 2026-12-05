"""MOODIE WORLD — a diary, mood tracker and tiny virtual world.

Single-file Flask app: models, server-side coin engine, all page routes and the
JSON API used by the frontend. Run with `python app.py`, production uses
`gunicorn app:app`.
"""
import io
import json
import os
import re
import tempfile
import time
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from pathlib import Path

from dotenv import load_dotenv
from flask import (
    Flask,
    abort,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    send_file,
    session,
    url_for,
)
from flask_login import (
    LoginManager,
    UserMixin,
    current_user,
    login_required,
    login_user,
    logout_user,
)
from flask_sqlalchemy import SQLAlchemy
from flask_wtf.csrf import CSRFError, CSRFProtect
from PIL import Image, UnidentifiedImageError
from sqlalchemy import UniqueConstraint, func, inspect
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

import ai_service
import catalog

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

MONTHS_MN = [
    "1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар",
    "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар",
]
WEEKDAYS_MN = ["Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба", "Ням"]
WEEKDAYS_SHORT_MN = ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"]

STARTING_COINS = 100

try:
    from zoneinfo import ZoneInfo

    LOCAL_TZ = ZoneInfo("Asia/Ulaanbaatar")
except Exception:  # pragma: no cover - exotic platforms without tzdata
    LOCAL_TZ = timezone(timedelta(hours=8))


def local_now():
    return datetime.now(LOCAL_TZ)


def today_local():
    return local_now().date()


def utc_now():
    """Naive UTC timestamps, portable across SQLite and Postgres."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def shift_month(year, month, delta):
    index = (year * 12 + (month - 1)) + delta
    return index // 12, index % 12 + 1


def month_bounds(year, month):
    start = date(year, month, 1)
    ny, nm = shift_month(year, month, 1)
    return start, date(ny, nm, 1)


def parse_iso_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


def date_key(d):
    return d.isoformat()


def writable_data_dir():
    """Return a directory SQLite can write to.

    Serverless platforms (Vercel) mount the project read-only, so fall back to
    the OS temp directory instead of failing on import.
    """
    for candidate in (BASE_DIR / "instance", Path(tempfile.gettempdir()) / "moodie-world"):
        try:
            candidate.mkdir(parents=True, exist_ok=True)
            probe = candidate / ".write-test"
            probe.write_text("ok", encoding="utf-8")
            probe.unlink()
            return candidate
        except OSError:
            continue
    raise RuntimeError("No writable directory available for the SQLite database.")


def database_uri():
    raw = os.environ.get("DATABASE_URL", "").strip()
    if raw:
        if raw.startswith("postgres://"):
            raw = raw.replace("postgres://", "postgresql://", 1)
        return raw
    return "sqlite:///" + str(writable_data_dir() / "moodie.db")


class Config:
    PRODUCTION = os.environ.get("FLASK_ENV", "development").lower() == "production"
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-moodie-world-change-me")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    MAX_CONTENT_LENGTH = 8 * 1024 * 1024
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = PRODUCTION
    REMEMBER_COOKIE_HTTPONLY = True
    REMEMBER_COOKIE_SAMESITE = "Lax"
    WTF_CSRF_TIME_LIMIT = None  # sessions still protect the token
    PREFERRED_URL_SCHEME = "https" if PRODUCTION else "http"

    SQLALCHEMY_DATABASE_URI = database_uri()
    SQLALCHEMY_ENGINE_OPTIONS = (
        {"pool_pre_ping": True, "pool_recycle": 280}
        if SQLALCHEMY_DATABASE_URI.startswith("postgresql")
        else {}
    )


db = SQLAlchemy()
login_manager = LoginManager()
csrf = CSRFProtect()


# --------------------------------------------------------------------------
# Models
# --------------------------------------------------------------------------
class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(40), nullable=False, unique=True)
    email = db.Column(db.String(255), nullable=False, unique=True)
    password_hash = db.Column(db.String(255), nullable=False)
    theme = db.Column(db.String(20), nullable=False, default="minimalist")
    coins = db.Column(db.Integer, nullable=False, default=0)
    avatar_json = db.Column(db.Text, nullable=False, default="{}")
    privacy_json = db.Column(db.Text, nullable=False, default="{}")
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)

    diaries = db.relationship(
        "DiaryEntry", back_populates="user", cascade="all, delete-orphan", lazy="select"
    )
    moods = db.relationship(
        "MoodLog", back_populates="user", cascade="all, delete-orphan", lazy="select"
    )
    transactions = db.relationship(
        "CoinTransaction", back_populates="user", cascade="all, delete-orphan", lazy="select"
    )
    inventory = db.relationship(
        "InventoryItem", back_populates="user", cascade="all, delete-orphan", lazy="select"
    )
    room_items = db.relationship(
        "RoomItem", back_populates="user", cascade="all, delete-orphan", lazy="select"
    )
    chat_messages = db.relationship(
        "ChatMessage", back_populates="user", cascade="all, delete-orphan", lazy="select"
    )

    # -- JSON helpers -------------------------------------------------
    @property
    def avatar_map(self):
        try:
            data = json.loads(self.avatar_json or "{}")
            return data if isinstance(data, dict) else {}
        except (ValueError, TypeError):
            return {}

    def avatar_config(self, theme=None):
        theme = theme or self.theme
        if theme not in catalog.THEMES:
            theme = "minimalist"
        return catalog.normalize_avatar(theme, self.avatar_map.get(theme))

    def set_avatar_config(self, theme, config):
        data = self.avatar_map
        data[theme] = config
        self.avatar_json = json.dumps(data)

    @property
    def privacy(self):
        try:
            data = json.loads(self.privacy_json or "{}")
            return data if isinstance(data, dict) else {}
        except (ValueError, TypeError):
            return {}

    def set_privacy(self, data):
        self.privacy_json = json.dumps(data)

    @property
    def private_mode(self):
        return bool(self.privacy.get("private_mode"))

    @property
    def auto_clear_chat(self):
        return bool(self.privacy.get("auto_clear_chat"))

    def owned_ids(self):
        owned = {row.item_id for row in self.inventory}
        owned.update(item["id"] for item in catalog.ITEMS.values() if item["price"] == 0)
        return owned


class DiaryEntry(db.Model):
    __tablename__ = "diary_entries"
    __table_args__ = (UniqueConstraint("user_id", "entry_date", name="uq_diary_user_date"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    entry_date = db.Column(db.Date, nullable=False)
    mood = db.Column(db.String(20))
    title = db.Column(db.String(160), nullable=False, default="")
    body = db.Column(db.Text, nullable=False, default="")
    stickers_json = db.Column(db.Text, nullable=False, default="[]")
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)
    updated_at = db.Column(db.DateTime, nullable=False, default=utc_now)

    user = db.relationship("User", back_populates="diaries")
    image = db.relationship(
        "DiaryImage", back_populates="entry", uselist=False, cascade="all, delete-orphan"
    )

    @property
    def stickers(self):
        try:
            value = json.loads(self.stickers_json or "[]")
            return [s for s in value if s in catalog.STICKERS][:16] if isinstance(value, list) else []
        except (ValueError, TypeError):
            return []


class DiaryImage(db.Model):
    __tablename__ = "diary_images"

    id = db.Column(db.Integer, primary_key=True)
    entry_id = db.Column(
        db.Integer, db.ForeignKey("diary_entries.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    mime = db.Column(db.String(40), nullable=False, default="image/jpeg")
    data = db.Column(db.LargeBinary, nullable=False)

    entry = db.relationship("DiaryEntry", back_populates="image")


class MoodLog(db.Model):
    __tablename__ = "mood_logs"
    __table_args__ = (UniqueConstraint("user_id", "log_date", name="uq_mood_user_date"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    log_date = db.Column(db.Date, nullable=False)
    mood = db.Column(db.String(20), nullable=False)
    updated_at = db.Column(db.DateTime, nullable=False, default=utc_now)

    user = db.relationship("User", back_populates="moods")


class CoinTransaction(db.Model):
    __tablename__ = "coin_transactions"
    __table_args__ = (UniqueConstraint("user_id", "award_key", name="uq_coin_user_key"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    amount = db.Column(db.Integer, nullable=False)
    reason = db.Column(db.String(120), nullable=False)
    award_key = db.Column(db.String(80), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)

    user = db.relationship("User", back_populates="transactions")


class InventoryItem(db.Model):
    __tablename__ = "inventory_items"
    __table_args__ = (UniqueConstraint("user_id", "item_id", name="uq_inventory_user_item"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    item_id = db.Column(db.String(40), nullable=False)
    acquired_at = db.Column(db.DateTime, nullable=False, default=utc_now)

    user = db.relationship("User", back_populates="inventory")


class RoomItem(db.Model):
    __tablename__ = "room_items"
    __table_args__ = (UniqueConstraint("user_id", "theme", "item_id", name="uq_room_user_item"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    theme = db.Column(db.String(20), nullable=False)
    item_id = db.Column(db.String(40), nullable=False)
    x = db.Column(db.Float, nullable=False, default=50)
    y = db.Column(db.Float, nullable=False, default=50)

    user = db.relationship("User", back_populates="room_items")


class ChatMessage(db.Model):
    __tablename__ = "chat_messages"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = db.Column(db.String(12), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utc_now)

    user = db.relationship("User", back_populates="chat_messages")


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------
class ApiError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


def api_login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not current_user.is_authenticated:
            return jsonify({"ok": False, "error": "Эхлээд нэвтэрнэ үү."}), 401
        return fn(*args, **kwargs)

    return wrapper


def json_body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def text_value(value, max_len, field="Талбар"):
    if value is None:
        return ""
    if not isinstance(value, str):
        raise ApiError(f"{field} буруу байна.")
    value = value.strip()
    if len(value) > max_len:
        raise ApiError(f"{field} хэт урт байна (дээд тал нь {max_len} тэмдэгт).")
    return value


def hash_password(password):
    # PBKDF2 works on every Python build (some system Pythons lack hashlib.scrypt).
    return generate_password_hash(password, method="pbkdf2:sha256:600000", salt_length=16)


def valid_email(value):
    return bool(re.match(r"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$", value or ""))


def valid_username(value):
    return bool(re.match(r"^[\w\u0400-\u04FF][\w\u0400-\u04FF ._-]{2,29}$", value or ""))


def award_coins(user, amount, reason, key):
    """Award coins once per key. Uses a savepoint so a duplicate never breaks
    the surrounding diary transaction."""
    if amount <= 0:
        return 0
    if CoinTransaction.query.filter_by(user_id=user.id, award_key=key).first():
        return 0
    savepoint = db.session.begin_nested()
    try:
        db.session.add(
            CoinTransaction(user_id=user.id, amount=amount, reason=reason, award_key=key)
        )
        db.session.flush()
        savepoint.commit()
    except IntegrityError:
        savepoint.rollback()
        return 0
    user.coins = (user.coins or 0) + amount
    return amount


def diary_dates(user):
    rows = (
        db.session.query(DiaryEntry.entry_date)
        .filter(DiaryEntry.user_id == user.id)
        .all()
    )
    return {row[0] for row in rows}


def streak_days(user, upto=None):
    dates = diary_dates(user)
    cursor = upto or today_local()
    if cursor not in dates:
        # A live streak should still show the run that ended yesterday.
        cursor = cursor - timedelta(days=1)
    count = 0
    while cursor in dates:
        count += 1
        cursor -= timedelta(days=1)
    return count


def grant_streak_bonus(user, entry_date):
    """+15 at 3 days, +50 at 7 and every 7th day after that. Once per day."""
    if entry_date != today_local():
        return 0
    streak = streak_days(user, entry_date)
    if streak >= 7 and streak % 7 == 0:
        return award_coins(user, 50, f"{streak} өдрийн дараалсан diary", f"streak:{entry_date}")
    if streak >= 3 and streak % 3 == 0:
        return award_coins(user, 15, f"{streak} өдрийн дараалсан diary", f"streak:{entry_date}")
    return 0


def upsert_mood(user, mood_key, log_date, award=True):
    log = MoodLog.query.filter_by(user_id=user.id, log_date=log_date).first()
    if log:
        log.mood = mood_key
        log.updated_at = utc_now()
    else:
        log = MoodLog(user_id=user.id, log_date=log_date, mood=mood_key)
        db.session.add(log)
    awarded = 0
    if award and log_date == today_local():
        awarded = award_coins(user, 5, "Өдрийн mood", f"mood:{log_date}")
    return log, awarded


def entry_payload(entry, private_mode=False):
    if not entry:
        return None
    return {
        "id": entry.id,
        "date": date_key(entry.entry_date),
        "mood": entry.mood,
        "title": entry.title or "",
        "body": entry.body or "",
        "stickers": entry.stickers,
        "image_url": url_for("media", entry_id=entry.id) if entry.image else None,
        "updated_at": entry.updated_at.isoformat() if entry.updated_at else None,
    }


def recent_diary_rows(user, limit=14):
    return (
        DiaryEntry.query.filter_by(user_id=user.id)
        .order_by(DiaryEntry.entry_date.desc())
        .limit(limit)
        .all()
    )


def default_room_layout(theme):
    """A starter arrangement using that theme's free furniture."""
    free = next(
        (i for i in catalog.theme_items(theme, "furniture") if i["price"] == 0), None
    )
    return [{"item_id": free["id"], "x": 34, "y": 76}] if free else []


def apply_chat_retention(user):
    if not user.auto_clear_chat:
        return 0
    cutoff = utc_now() - timedelta(days=7)
    deleted = ChatMessage.query.filter(
        ChatMessage.user_id == user.id, ChatMessage.created_at < cutoff
    ).delete(synchronize_session=False)
    db.session.commit()
    return deleted


def store_image(entry, file_storage):
    data = file_storage.read(5 * 1024 * 1024 + 1)
    if not data:
        raise ApiError("Зураг хоосон байна.")
    if len(data) > 5 * 1024 * 1024:
        raise ApiError("Зургийн хэмжээ 5MB-аас бага байх ёстой.")
    try:
        probe = Image.open(io.BytesIO(data))
        probe.verify()
        image = Image.open(io.BytesIO(data))
        image.load()
    except (UnidentifiedImageError, OSError, ValueError):
        raise ApiError("Зөвхөн PNG, JPG, WEBP эсвэл GIF зураг оруулна уу.")
    if image.width < 8 or image.height < 8:
        raise ApiError("Зураг хэт жижиг байна.")
    image.thumbnail((1600, 1600), Image.LANCZOS)
    if image.mode in ("RGBA", "LA", "P"):
        background = Image.new("RGB", image.size, (255, 252, 247))
        converted = image.convert("RGBA")
        background.paste(converted, mask=converted.split()[-1])
        image = background
    else:
        image = image.convert("RGB")
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=84, optimize=True, progressive=True)
    payload = buffer.getvalue()
    if entry.image is None:
        entry.image = DiaryImage(mime="image/jpeg", data=payload)
    else:
        entry.image.mime = "image/jpeg"
        entry.image.data = payload


def display_date(value):
    if not value:
        return ""
    return f"{value.year} оны {value.month}-р сарын {value.day}"


def display_date_long(value):
    if not value:
        return ""
    return f"{display_date(value)}, {WEEKDAYS_MN[value.weekday()]} гараг"


# --------------------------------------------------------------------------
# App factory
# --------------------------------------------------------------------------
def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    if Config.PRODUCTION and app.config["SECRET_KEY"].startswith("dev-secret"):
        raise RuntimeError(
            "SECRET_KEY environment variable is required in production. "
            "Generate one with: python -c \"import secrets; print(secrets.token_hex(32))\""
        )

    db.init_app(app)
    login_manager.init_app(app)
    csrf.init_app(app)

    login_manager.login_view = "login"
    login_manager.login_message = "Үргэлжлүүлэхийн тулд нэвтэрнэ үү."
    login_manager.login_message_category = "info"
    login_manager.session_protection = "basic"

    @login_manager.user_loader
    def load_user(user_id):
        try:
            return db.session.get(User, int(user_id))
        except (TypeError, ValueError):
            return None

    # -- Jinja helpers -------------------------------------------------
    @app.template_filter("mn_date")
    def mn_date(value):
        return display_date(value)

    @app.template_filter("mn_date_long")
    def mn_date_long(value):
        return display_date_long(value)

    @app.template_filter("coins")
    def coins_filter(value):
        return f"{int(value or 0):,}".replace(",", " ")

    @app.context_processor
    def inject_globals():
        theme_key = "minimalist"
        if current_user.is_authenticated and current_user.theme in catalog.THEMES:
            theme_key = current_user.theme
        current_theme = catalog.THEMES[theme_key]
        avatar_items = {}
        if current_user.is_authenticated:
            config = current_user.avatar_config(theme_key)
            avatar_items = {
                slot: catalog.get_item(item_id)
                for slot, item_id in config.items()
                if catalog.get_item(item_id)
            }
        else:
            avatar_items = {
                slot: catalog.get_item(item_id)
                for slot, item_id in catalog.default_avatar(theme_key).items()
                if catalog.get_item(item_id)
            }
        return {
            "THEMES": catalog.THEMES,
            "THEME_ORDER": catalog.THEME_ORDER,
            "MOODS": catalog.MOODS,
            "MOOD_MAP": catalog.MOOD_MAP,
            "STICKERS": catalog.STICKERS,
            "CATEGORY_LABELS": catalog.CATEGORY_LABELS,
            "SHOP_CATEGORIES": catalog.SHOP_CATEGORIES,
            "theme": theme_key,
            "current_theme": current_theme,
            "my_avatar_items": avatar_items,
            "coins": current_user.coins if current_user.is_authenticated else 0,
            "ai_ready": ai_service.is_configured(),
            "today": today_local(),
        }

    # -- Error handlers ------------------------------------------------
    @app.errorhandler(ApiError)
    def handle_api_error(error):
        return jsonify({"ok": False, "error": error.message}), error.status

    @app.errorhandler(CSRFError)
    def handle_csrf(error):
        if request.path.startswith("/api/"):
            return jsonify({"ok": False, "error": "Хугацаа дууссан. Хуудсыг дахин ачаална уу."}), 400
        flash("Аюулгүй байдлын токен хугацаа дууссан. Дахин оролдоно уу.", "error")
        return redirect(request.referrer or url_for("index"))

    @app.errorhandler(413)
    def too_large(error):
        if request.path.startswith("/api/"):
            return jsonify({"ok": False, "error": "Файл хэт том байна (дээд тал нь 5MB)."}), 413
        return render_template("error.html", code=413, message="Файл хэт том байна."), 413

    @app.errorhandler(404)
    def not_found(error):
        if request.path.startswith("/api/"):
            return jsonify({"ok": False, "error": "Олдсонгүй."}), 404
        return render_template("error.html", code=404, message="Энэ хуудас олдсонгүй."), 404

    @app.errorhandler(500)
    def server_error(error):
        db.session.rollback()
        app.logger.exception("Unhandled error on %s", request.path)
        if request.path.startswith("/api/"):
            return jsonify({"ok": False, "error": "Серверийн алдаа гарлаа. Дахин оролдоно уу."}), 500
        return (
            render_template("error.html", code=500, message="Серверийн алдаа гарлаа."),
            500,
        )

    @app.after_request
    def security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Permissions-Policy", "geolocation=(), microphone=(), camera=()"
        )
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
            "script-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'self'; "
            "form-action 'self'; frame-ancestors 'none'",
        )
        if request.path.startswith("/api/") or (
            current_user.is_authenticated and not request.path.startswith("/static/")
        ):
            response.headers.setdefault("Cache-Control", "no-store, private")
        return response

    # -- Pages ---------------------------------------------------------
    @app.get("/")
    def index():
        return render_template("index.html")

    @app.get("/game")
    def game():
        # The single most important flow: GAME → DIARY, nothing in between.
        if not current_user.is_authenticated:
            return redirect(url_for("login", next="/diary"))
        return redirect(url_for("diary"))

    @app.route("/login", methods=["GET", "POST"])
    def login():
        if current_user.is_authenticated:
            return redirect(url_for("diary"))
        next_url = request.args.get("next") or request.form.get("next") or ""
        if (
            not next_url.startswith("/")
            or next_url.startswith("//")
            or "\\" in next_url
            or "\n" in next_url
        ):
            next_url = "/diary"
        if request.method == "POST":
            identity = (request.form.get("identity") or "").strip().lower()
            password = request.form.get("password") or ""
            attempts = session.get("login_attempts", [])
            now_ts = time.time()
            attempts = [t for t in attempts if now_ts - t < 600]
            if len(attempts) >= 8:
                flash("Хэт олон оролдлого. 10 минутын дараа дахин оролдоно уу.", "error")
                return render_template("login.html", next_url=next_url), 429
            user = None
            if identity:
                user = User.query.filter(
                    (func.lower(User.email) == identity)
                    | (func.lower(User.username) == identity)
                ).first()
            if user is None or not check_password_hash(user.password_hash, password):
                attempts.append(now_ts)
                session["login_attempts"] = attempts
                flash("Имэйл/нэр эсвэл нууц үг буруу байна.", "error")
                return render_template("login.html", next_url=next_url), 401
            session.pop("login_attempts", None)
            login_user(user, remember=bool(request.form.get("remember")))
            flash(f"Тавтай морил, {user.username}!", "success")
            return redirect(next_url)
        return render_template("login.html", next_url=next_url)

    @app.route("/register", methods=["GET", "POST"])
    def register():
        if current_user.is_authenticated:
            return redirect(url_for("diary"))
        if request.method == "POST":
            username = (request.form.get("username") or "").strip()
            email = (request.form.get("email") or "").strip().lower()
            password = request.form.get("password") or ""
            confirm = request.form.get("confirm") or ""
            errors = []
            if not valid_username(username):
                errors.append("Нэр 3-30 тэмдэгт, үсэг, тоо, зай, цэг, зураас ашиглаж болно.")
            if not valid_email(email):
                errors.append("Имэйл хаяг буруу байна.")
            if len(password) < 8:
                errors.append("Нууц үг хамгийн багадаа 8 тэмдэгт байх ёстой.")
            if password != confirm:
                errors.append("Нууц үг давталт таарахгүй байна.")
            if User.query.filter(func.lower(User.email) == email).first() if email else False:
                errors.append("Энэ имэйлээр бүртгэлтэй байна.")
            if username and User.query.filter(func.lower(User.username) == username.lower()).first():
                errors.append("Энэ нэр аль хэдийн ашиглагдаж байна.")
            if errors:
                for err in errors:
                    flash(err, "error")
                return render_template("register.html", username=username, email=email), 400

            user = User(
                username=username,
                email=email,
                password_hash=hash_password(password),
                coins=STARTING_COINS,
                theme="minimalist",
                avatar_json="{}",
            )
            db.session.add(user)
            db.session.flush()
            db.session.add(
                CoinTransaction(
                    user_id=user.id,
                    amount=STARTING_COINS,
                    reason="Тавтай морил бонус",
                    award_key="welcome",
                )
            )
            db.session.commit()
            login_user(user)
            flash("Бүртгэл амжилттай. 100 зоос бэлэглэлээ!", "success")
            return redirect(url_for("diary"))
        return render_template("register.html", username="", email="")

    @app.post("/logout")
    def logout():
        if current_user.is_authenticated:
            logout_user()
        flash("Амжилттай гарлаа.", "info")
        return redirect(url_for("index"))

    @app.get("/diary")
    @login_required
    def diary():
        selected = parse_iso_date(request.args.get("date")) or today_local()
        if selected > today_local():
            selected = today_local()
        entry = DiaryEntry.query.filter_by(
            user_id=current_user.id, entry_date=selected
        ).first()
        mood_log = MoodLog.query.filter_by(user_id=current_user.id, log_date=selected).first()
        transactions = (
            CoinTransaction.query.filter_by(user_id=current_user.id)
            .order_by(CoinTransaction.created_at.desc(), CoinTransaction.id.desc())
            .limit(6)
            .all()
        )
        return render_template(
            "diary.html",
            entry=entry,
            entry_date=selected,
            mood_log=mood_log,
            recent=recent_diary_rows(current_user),
            streak=streak_days(current_user),
            transactions=transactions,
        )

    @app.get("/calendar")
    @login_required
    def calendar_view():
        today = today_local()
        raw = request.args.get("month") or ""
        year, month = today.year, today.month
        if re.match(r"^\d{4}-\d{2}$", raw):
            year, month = int(raw[:4]), int(raw[5:7])
            if not 1 <= month <= 12 or not 2000 <= year <= 2100:
                year, month = today.year, today.month
        start, end = month_bounds(year, month)
        moods = MoodLog.query.filter(
            MoodLog.user_id == current_user.id,
            MoodLog.log_date >= start,
            MoodLog.log_date < end,
        ).all()
        entries = DiaryEntry.query.filter(
            DiaryEntry.user_id == current_user.id,
            DiaryEntry.entry_date >= start,
            DiaryEntry.entry_date < end,
        ).all()
        mood_by_date = {m.log_date: m.mood for m in moods}
        entry_by_date = {e.entry_date: e for e in entries}

        weeks = []
        week = []
        cursor = start - timedelta(days=start.weekday())
        while cursor < end or week:
            week.append(
                {
                    "date": cursor,
                    "in_month": cursor.month == month,
                    "mood": mood_by_date.get(cursor),
                    "entry": entry_by_date.get(cursor),
                    "is_today": cursor == today,
                    "is_future": cursor > today,
                }
            )
            if cursor.weekday() == 6:
                weeks.append(week)
                week = []
                if cursor + timedelta(days=1) >= end:
                    break
            cursor += timedelta(days=1)

        counts = {}
        for mood in mood_by_date.values():
            counts[mood] = counts.get(mood, 0) + 1
        distribution = [
            {
                "key": key,
                "label": catalog.MOOD_MAP[key]["label"],
                "emoji": catalog.MOOD_MAP[key]["emoji"],
                "color": catalog.MOOD_MAP[key]["color"],
                "count": count,
                "percent": round(count * 100 / max(len(mood_by_date), 1)),
            }
            for key, count in sorted(counts.items(), key=lambda kv: -kv[1])
        ]

        week_days = []
        for offset in range(6, -1, -1):
            day = today - timedelta(days=offset)
            log = MoodLog.query.filter_by(user_id=current_user.id, log_date=day).first()
            written = DiaryEntry.query.filter_by(user_id=current_user.id, entry_date=day).first()
            week_days.append(
                {
                    "date": day,
                    "short": WEEKDAYS_SHORT_MN[day.weekday()],
                    "mood": log.mood if log else None,
                    "written": bool(written),
                    "is_today": day == today,
                }
            )

        prev_year, prev_month = shift_month(year, month, -1)
        next_year, next_month = shift_month(year, month, 1)
        total_days = (end - start).days
        return render_template(
            "mood_calendar.html",
            year=year,
            month=month,
            month_label=f"{year} оны {MONTHS_MN[month - 1]}",
            weeks=weeks,
            weekdays=WEEKDAYS_MN,
            distribution=distribution,
            week_days=week_days,
            entry_count=len(entries),
            mood_days=len(mood_by_date),
            total_days=total_days,
            prev_month=f"{prev_year:04d}-{prev_month:02d}",
            next_month=f"{next_year:04d}-{next_month:02d}",
            is_current_month=(year == today.year and month == today.month),
            streak=streak_days(current_user),
            best_mood=distribution[0] if distribution else None,
        )

    @app.get("/avatar")
    @login_required
    def avatar():
        theme_key = current_user.theme if current_user.theme in catalog.THEMES else "minimalist"
        config = current_user.avatar_config(theme_key)
        owned = current_user.owned_ids()
        groups = []
        for cat, label in catalog.CATEGORIES:
            if cat == "furniture" or cat == "decorations":
                continue
            items = [
                {
                    **item,
                    "owned": item["id"] in owned,
                    "equipped": item["id"] in config.values(),
                }
                for item in catalog.theme_items(theme_key, cat)
            ]
            groups.append({"key": cat, "label": label, "items": items})
        return render_template(
            "avatar.html",
            groups=groups,
            config=config,
            owned=owned,
            theme_items=[i for i in catalog.theme_items(theme_key) if i["cat"] not in ("furniture", "decorations")],
        )

    @app.get("/shop")
    @login_required
    def shop():
        theme_key = current_user.theme if current_user.theme in catalog.THEMES else "minimalist"
        active_cat = request.args.get("cat") or "all"
        if active_cat != "all" and active_cat not in dict(catalog.SHOP_CATEGORIES):
            active_cat = "all"
        owned = current_user.owned_ids()
        items = []
        for cat, _label in catalog.SHOP_CATEGORIES:
            if active_cat != "all" and cat != active_cat:
                continue
            for item in catalog.theme_items(theme_key, cat):
                items.append({**item, "owned": item["id"] in owned})
        items.sort(key=lambda i: (i["owned"], i["price"], i["name"]))
        return render_template(
            "shop.html",
            items=items,
            active_cat=active_cat,
            owned_count=len([i for i in catalog.theme_items(theme_key) if i["id"] in owned]),
            total_count=len(catalog.theme_items(theme_key)),
        )

    @app.get("/room")
    @login_required
    def room():
        theme_key = current_user.theme if current_user.theme in catalog.THEMES else "minimalist"
        owned = current_user.owned_ids()
        saved = (
            RoomItem.query.filter_by(user_id=current_user.id, theme=theme_key)
            .order_by(RoomItem.y)
            .all()
        )
        placements = (
            [{"item_id": r.item_id, "x": r.x, "y": r.y} for r in saved]
            if saved
            else default_room_layout(theme_key)
        )
        available = []
        for cat in ("furniture", "decorations"):
            for item in catalog.theme_items(theme_key, cat):
                if item["id"] in owned:
                    available.append({**item, "placed": any(p["item_id"] == item["id"] for p in placements)})
        return render_template(
            "room.html",
            placements=placements,
            available=available,
            room_theme=current_theme_room(theme_key),
            saved=bool(saved),
        )

    @app.get("/chat")
    @login_required
    def chat():
        deleted = apply_chat_retention(current_user)
        if deleted:
            flash("Хуучин чатны түүхийг тохиргооны дагуу устгалаа.", "info")
        messages = (
            ChatMessage.query.filter_by(user_id=current_user.id)
            .order_by(ChatMessage.id.asc())
            .all()
        )[-100:]
        return render_template(
            "ai_chat.html",
            messages=messages,
            ai_ready=ai_service.is_configured(),
        )

    @app.get("/settings")
    @login_required
    def settings():
        counts = {
            "diaries": DiaryEntry.query.filter_by(user_id=current_user.id).count(),
            "moods": MoodLog.query.filter_by(user_id=current_user.id).count(),
            "chat": ChatMessage.query.filter_by(user_id=current_user.id).count(),
            "items": len(current_user.owned_ids()),
        }
        return render_template("settings.html", counts=counts, privacy=current_user.privacy)

    # -- Diary API -----------------------------------------------------
    @app.post("/api/diary")
    @api_login_required
    def save_diary():
        form = request.form
        entry_date = parse_iso_date(form.get("date")) or today_local()
        if entry_date > today_local():
            raise ApiError("Ирээдүйн өдрөөр diary бичих боломжгүй.")
        title = text_value(form.get("title"), 160, "Гарчиг")
        body = text_value(form.get("body"), 20000, "Diary")
        mood = (form.get("mood") or "").strip() or None
        if mood and mood not in catalog.MOOD_MAP:
            raise ApiError("Mood буруу сонгогдсон байна.")
        if not body and not title:
            raise ApiError("Diary хоосон байна. Ядаж гарчиг эсвэл бичвэр бичнэ үү.")
        try:
            stickers_raw = json.loads(form.get("stickers") or "[]")
        except ValueError:
            stickers_raw = []
        stickers = (
            [s for s in stickers_raw if s in catalog.STICKERS][:16]
            if isinstance(stickers_raw, list)
            else []
        )

        entry = DiaryEntry.query.filter_by(
            user_id=current_user.id, entry_date=entry_date
        ).first()
        created = entry is None
        if created:
            entry = DiaryEntry(user_id=current_user.id, entry_date=entry_date)
            db.session.add(entry)
        entry.title = title
        entry.body = body
        entry.mood = mood
        entry.stickers_json = json.dumps(stickers)
        entry.updated_at = utc_now()

        upload = request.files.get("image")
        if form.get("remove_image") == "1" and entry.image is not None:
            db.session.delete(entry.image)
            entry.image = None
        if upload and upload.filename:
            store_image(entry, upload)

        awards = []
        mood_awarded = 0
        if mood:
            _, mood_awarded = upsert_mood(
                current_user, mood, entry_date, award=(entry_date == today_local())
            )
            if mood_awarded:
                awards.append({"amount": mood_awarded, "reason": "Өдрийн mood"})
        diary_awarded = 0
        if entry_date == today_local():
            diary_awarded = award_coins(
                current_user, 20, "Diary хадгалсан", f"diary:{entry_date}"
            )
            if diary_awarded:
                awards.append({"amount": diary_awarded, "reason": "Diary хадгалсан"})

        db.session.flush()
        streak = streak_days(current_user)
        bonus = grant_streak_bonus(current_user, entry_date)
        if bonus:
            awards.append({"amount": bonus, "reason": f"{streak} өдрийн дараалал"})

        db.session.commit()
        return jsonify(
            {
                "ok": True,
                "entry": entry_payload(entry),
                "created": created,
                "coins": current_user.coins,
                "awards": awards,
                "streak": streak,
                "message": "Diary хадгалагдлаа.",
            }
        )

    @app.get("/api/diary/<entry_date>")
    @api_login_required
    def get_diary(entry_date):
        parsed = parse_iso_date(entry_date)
        if not parsed:
            raise ApiError("Огноо буруу байна.")
        entry = DiaryEntry.query.filter_by(
            user_id=current_user.id, entry_date=parsed
        ).first()
        log = MoodLog.query.filter_by(user_id=current_user.id, log_date=parsed).first()
        return jsonify(
            {
                "ok": True,
                "entry": entry_payload(entry),
                "mood": (entry.mood if entry and entry.mood else (log.mood if log else None)),
                "coins": current_user.coins,
            }
        )

    @app.get("/api/diary/list")
    @api_login_required
    def list_diary():
        query = DiaryEntry.query.filter_by(user_id=current_user.id)
        search = (request.args.get("q") or "").strip()
        if search:
            like = f"%{search}%"
            query = query.filter(
                DiaryEntry.title.ilike(like) | DiaryEntry.body.ilike(like)
            )
        entries = query.order_by(DiaryEntry.entry_date.desc()).limit(40).all()
        return jsonify(
            {
                "ok": True,
                "entries": [
                    {
                        "id": e.id,
                        "date": date_key(e.entry_date),
                        "title": e.title or "Гарчиггүй",
                        "mood": e.mood,
                        "preview": (e.body or "").strip()[:90],
                    }
                    for e in entries
                ],
            }
        )

    @app.delete("/api/diary/<int:entry_id>")
    @api_login_required
    def delete_diary(entry_id):
        entry = DiaryEntry.query.filter_by(id=entry_id, user_id=current_user.id).first()
        if not entry:
            raise ApiError("Diary олдсонгүй.", 404)
        db.session.delete(entry)
        db.session.commit()
        return jsonify({"ok": True, "message": "Diary устгагдлаа.", "coins": current_user.coins})

    @app.post("/api/diary/delete-all")
    @api_login_required
    def delete_all_diaries():
        if (json_body().get("confirm") or "") != "УСТГАХ":
            raise ApiError('Баталгаажуулахын тулд "УСТГАХ" гэж бичнэ үү.')
        count = DiaryEntry.query.filter_by(user_id=current_user.id).delete(synchronize_session=False)
        db.session.commit()
        return jsonify({"ok": True, "message": f"{count} diary устгагдлаа.", "coins": current_user.coins})

    @app.get("/media/<int:entry_id>")
    @login_required
    def media(entry_id):
        entry = DiaryEntry.query.filter_by(id=entry_id, user_id=current_user.id).first()
        if not entry or not entry.image:
            abort(404)
        response = send_file(
            io.BytesIO(entry.image.data), mimetype=entry.image.mime, max_age=0
        )
        response.headers["Cache-Control"] = "private, max-age=86400"
        return response

    # -- Mood API ------------------------------------------------------
    @app.post("/api/mood")
    @api_login_required
    def save_mood():
        data = json_body()
        mood = data.get("mood")
        if mood not in catalog.MOOD_MAP:
            raise ApiError("Mood буруу байна.")
        day = parse_iso_date(data.get("date")) or today_local()
        if day > today_local():
            raise ApiError("Ирээдүйн өдрийн mood сонгох боломжгүй.")
        _, awarded = upsert_mood(current_user, mood, day, award=True)
        db.session.commit()
        return jsonify(
            {
                "ok": True,
                "awards": [{"amount": awarded, "reason": "Өдрийн mood"}] if awarded else [],
                "coins": current_user.coins,
                "mood": mood,
            }
        )

    # -- Avatar API ----------------------------------------------------
    @app.post("/api/avatar")
    @api_login_required
    def save_avatar():
        theme_key = current_user.theme if current_user.theme in catalog.THEMES else "minimalist"
        data = json_body().get("config")
        if not isinstance(data, dict):
            raise ApiError("Avatar тохиргоо буруу байна.")
        owned = current_user.owned_ids()
        config = current_user.avatar_config(theme_key)
        for slot, cat in catalog.SLOT_CATEGORY.items():
            if slot not in data:
                continue
            item_id = data.get(slot)
            if item_id is None:
                config[slot] = None
                continue
            item = catalog.get_item(item_id)
            if not item or item["cat"] != cat or item["theme"] != theme_key:
                raise ApiError("Энэ theme-д тохирохгүй зүйл байна.")
            if item_id not in owned:
                raise ApiError("Энэ зүйлийг эзэмшээгүй байна.")
            config[slot] = item_id
        current_user.set_avatar_config(theme_key, config)
        db.session.commit()
        return jsonify({"ok": True, "config": config, "message": "Баатар хадгалагдлаа."})

    # -- Shop API ------------------------------------------------------
    @app.post("/api/shop/buy")
    @api_login_required
    def buy_item():
        item = catalog.get_item(json_body().get("item_id"))
        if not item:
            raise ApiError("Бараа олдсонгүй.", 404)
        if item["theme"] != current_user.theme:
            raise ApiError("Энэ бараа өөр theme-д хамаарна.")
        if item["price"] == 0 or item["id"] in current_user.owned_ids():
            raise ApiError("Энэ бараа таны эзэмшилд байна.")
        price = item["price"]
        if (current_user.coins or 0) < price:
            raise ApiError("Зоос хүрэлцэхгүй байна. Diary бичиж зоос цуглуулаарай.")
        if InventoryItem.query.filter_by(user_id=current_user.id, item_id=item["id"]).first():
            raise ApiError("Энэ бараа таны эзэмшилд байна.")
        current_user.coins -= price
        db.session.add(InventoryItem(user_id=current_user.id, item_id=item["id"]))
        db.session.add(
            CoinTransaction(
                user_id=current_user.id,
                amount=-price,
                reason=f"Худалдан авалт: {item['name']}",
                award_key=f"buy:{item['id']}",
            )
        )
        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            raise ApiError("Худалдан авалт хийгдсэн байна.")
        return jsonify(
            {
                "ok": True,
                "coins": current_user.coins,
                "item_id": item["id"],
                "message": f"{item['name']} худалдан авлаа.",
            }
        )

    # -- Room API ------------------------------------------------------
    @app.post("/api/room")
    @api_login_required
    def save_room():
        theme_key = current_user.theme if current_user.theme in catalog.THEMES else "minimalist"
        raw = json_body().get("items")
        if not isinstance(raw, list):
            raise ApiError("Өрөөний тохиргоо буруу байна.")
        if len(raw) > 30:
            raise ApiError("Өрөөнд хамгийн ихдээ 30 зүйл байрлуулна.")
        owned = current_user.owned_ids()
        cleaned = []
        seen = set()
        for row in raw:
            if not isinstance(row, dict):
                continue
            item = catalog.get_item(row.get("item_id"))
            if not item or item["cat"] not in ("furniture", "decorations"):
                raise ApiError("Тавилга буруу байна.")
            if item["theme"] != theme_key:
                raise ApiError("Өөр theme-ийн тавилга байрлуулах боломжгүй.")
            if item["id"] not in owned:
                raise ApiError("Эзэмшээгүй тавилга байна.")
            if item["id"] in seen:
                continue
            seen.add(item["id"])
            try:
                x = float(row.get("x", 50))
                y = float(row.get("y", 60))
            except (TypeError, ValueError):
                raise ApiError("Байршил буруу байна.")
            cleaned.append(
                {"item_id": item["id"], "x": max(4, min(96, x)), "y": max(18, min(94, y))}
            )
        RoomItem.query.filter_by(user_id=current_user.id, theme=theme_key).delete(
            synchronize_session=False
        )
        for row in cleaned:
            db.session.add(
                RoomItem(
                    user_id=current_user.id,
                    theme=theme_key,
                    item_id=row["item_id"],
                    x=row["x"],
                    y=row["y"],
                )
            )
        db.session.commit()
        return jsonify({"ok": True, "message": "Өрөө хадгалагдлаа.", "count": len(cleaned)})

    # -- Chat API ------------------------------------------------------
    @app.post("/api/chat")
    @api_login_required
    def chat_send():
        message = text_value(json_body().get("message"), 2000, "Мессеж")
        if not message:
            raise ApiError("Мессеж хоосон байна.")
        day_start = utc_now().replace(hour=0, minute=0, second=0, microsecond=0)
        sent_today = ChatMessage.query.filter(
            ChatMessage.user_id == current_user.id,
            ChatMessage.role == "user",
            ChatMessage.created_at >= day_start,
        ).count()
        if sent_today >= 80:
            raise ApiError("Өнөөдрийн мессежийн хязгаарт хүрлээ. Маргааш үргэлжлүүлээрэй.", 429)

        history = [
            {"role": m.role, "content": m.content}
            for m in ChatMessage.query.filter_by(user_id=current_user.id)
            .order_by(ChatMessage.id.asc())
            .all()
        ][-14:]
        reply, mode = ai_service.generate_reply(history, message)

        user_msg = ChatMessage(user_id=current_user.id, role="user", content=message)
        bot_msg = ChatMessage(user_id=current_user.id, role="assistant", content=reply)
        db.session.add_all([user_msg, bot_msg])
        db.session.commit()
        return jsonify(
            {
                "ok": True,
                "reply": reply,
                "mode": mode,
                "user_message": {"id": user_msg.id, "role": "user", "content": message},
                "bot_message": {"id": bot_msg.id, "role": "assistant", "content": reply},
            }
        )

    @app.post("/api/chat/clear")
    @api_login_required
    def chat_clear():
        count = ChatMessage.query.filter_by(user_id=current_user.id).delete(
            synchronize_session=False
        )
        db.session.commit()
        return jsonify({"ok": True, "message": f"{count} мессеж устгагдлаа."})

    @app.post("/api/chat/to-diary")
    @api_login_required
    def chat_to_diary():
        messages = (
            ChatMessage.query.filter_by(user_id=current_user.id)
            .order_by(ChatMessage.id.desc())
            .limit(10)
            .all()
        )
        messages.reverse()
        if not messages:
            raise ApiError("Хадгалах чат байхгүй байна.")
        lines = []
        for m in messages:
            who = "Би" if m.role == "user" else "LET IT OUT"
            lines.append(f"{who}: {m.content}")
        block = "— LET IT OUT —\n" + "\n\n".join(lines)
        day = today_local()
        entry = DiaryEntry.query.filter_by(user_id=current_user.id, entry_date=day).first()
        if entry is None:
            entry = DiaryEntry(user_id=current_user.id, entry_date=day, mood=None, title="")
            db.session.add(entry)
        existing = (entry.body or "").strip()
        entry.body = (existing + ("\n\n" if existing else "") + block)[-20000:]
        entry.updated_at = utc_now()
        awarded = award_coins(current_user, 20, "Diary хадгалсан", f"diary:{day}")
        db.session.flush()
        grant_streak_bonus(current_user, day)
        db.session.commit()
        return jsonify(
            {
                "ok": True,
                "message": "Chat өнөөдрийн diary-д хадгалагдлаа.",
                "entry_id": entry.id,
                "entry_date": date_key(day),
                "coins": current_user.coins,
                "awards": [{"amount": awarded, "reason": "Diary хадгалсан"}] if awarded else [],
            }
        )

    # -- Settings API --------------------------------------------------
    @app.post("/api/theme")
    @api_login_required
    def set_theme():
        theme_key = json_body().get("theme")
        if theme_key not in catalog.THEMES:
            raise ApiError("Theme буруу байна.")
        current_user.theme = theme_key
        db.session.commit()
        return jsonify(
            {
                "ok": True,
                "theme": theme_key,
                "message": f"{catalog.THEMES[theme_key]['label']} theme идэвхжлээ.",
            }
        )

    @app.post("/api/profile")
    @api_login_required
    def update_profile():
        data = json_body()
        username = text_value(data.get("username"), 30, "Нэр")
        email = (data.get("email") or "").strip().lower()
        if not valid_username(username):
            raise ApiError("Нэр 3-30 тэмдэгт байх ёстой.")
        if not valid_email(email):
            raise ApiError("Имэйл хаяг буруу байна.")
        clash = User.query.filter(
            (func.lower(User.username) == username.lower()) & (User.id != current_user.id)
        ).first()
        if clash:
            raise ApiError("Энэ нэр аль хэдийн ашиглагдаж байна.")
        clash = User.query.filter(
            (func.lower(User.email) == email) & (User.id != current_user.id)
        ).first()
        if clash:
            raise ApiError("Энэ имэйл аль хэдийн бүртгэгдсэн байна.")
        current_user.username = username
        current_user.email = email
        db.session.commit()
        return jsonify({"ok": True, "message": "Профайл шинэчлэгдлээ.", "username": username})

    @app.post("/api/password")
    @api_login_required
    def update_password():
        data = json_body()
        current = data.get("current") or ""
        new = data.get("new") or ""
        if not check_password_hash(current_user.password_hash, current):
            raise ApiError("Одоогийн нууц үг буруу байна.")
        if len(new) < 8:
            raise ApiError("Шинэ нууц үг 8-аас доошгүй тэмдэгт байх ёстой.")
        current_user.password_hash = hash_password(new)
        db.session.commit()
        return jsonify({"ok": True, "message": "Нууц үг солигдлоо."})

    @app.post("/api/privacy")
    @api_login_required
    def update_privacy():
        data = json_body()
        current_user.set_privacy(
            {
                "private_mode": bool(data.get("private_mode")),
                "auto_clear_chat": bool(data.get("auto_clear_chat")),
            }
        )
        db.session.commit()
        return jsonify({"ok": True, "message": "Нууцлалын тохиргоо хадгалагдлаа."})

    @app.get("/settings/export")
    @login_required
    def export_data():
        diaries = (
            DiaryEntry.query.filter_by(user_id=current_user.id)
            .order_by(DiaryEntry.entry_date.asc())
            .all()
        )
        payload = {
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "account": {"username": current_user.username, "email": current_user.email},
            "coins": current_user.coins,
            "theme": current_user.theme,
            "diaries": [
                {
                    "date": date_key(e.entry_date),
                    "mood": e.mood,
                    "title": e.title,
                    "body": e.body,
                    "stickers": e.stickers,
                }
                for e in diaries
            ],
            "coin_history": [
                {
                    "amount": t.amount,
                    "reason": t.reason,
                    "at": t.created_at.isoformat() if t.created_at else None,
                }
                for t in current_user.transactions
            ],
            "inventory": sorted(current_user.owned_ids()),
            "avatar": current_user.avatar_map,
            "room": [
                {"theme": r.theme, "item_id": r.item_id, "x": r.x, "y": r.y}
                for r in current_user.room_items
            ],
        }
        buffer = io.BytesIO(
            json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        )
        return send_file(
            buffer,
            mimetype="application/json",
            as_attachment=True,
            download_name="moodie-world-export.json",
        )

    @app.post("/api/account/delete")
    @api_login_required
    def delete_account():
        data = json_body()
        user = db.session.get(User, current_user.id)
        if user is None:
            raise ApiError("Бүртгэл олдсонгүй.", 404)
        if not check_password_hash(user.password_hash, data.get("password") or ""):
            raise ApiError("Нууц үг буруу байна.")
        # Capture the real row before logout, the proxy becomes anonymous after.
        logout_user()
        db.session.delete(user)
        db.session.commit()
        return jsonify({"ok": True, "message": "Бүртгэл бүрэн устгагдлаа.", "redirect": url_for("index")})

    # -- CLI -----------------------------------------------------------
    @app.cli.command("init-db")
    def init_db_command():
        db.create_all()
        print("Database tables created.")

    with app.app_context():
        ensure_database()

    return app


def current_theme_room(theme_key):
    return catalog.THEMES.get(theme_key, catalog.THEMES["minimalist"])["room"]


def ensure_database():
    """Create tables, tolerating a Postgres cold start or concurrent workers."""
    last_error = None
    for _ in range(6):
        try:
            db.create_all()
            names = inspect(db.engine).get_table_names()
            if names:
                return
        except Exception as exc:  # noqa: BLE001 - cold start, races, permissions
            last_error = exc
            db.session.rollback()
            time.sleep(2)
    print(f"[DB] could not initialise tables: {last_error}")


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5001"))
    app.run(host="127.0.0.1", port=port, debug=not Config.PRODUCTION)
