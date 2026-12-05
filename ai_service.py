"""LET IT OUT — AI companion integration.

The API key lives only in the server environment. If no key is configured the
app answers with a small reflective fallback so the interface still works, and
the UI clearly marks the offline mode.
"""
import os

import requests

SYSTEM_PROMPT = """Чи бол "LET IT OUT" — MOODIE WORLD сайт доторх эелдэг, тайван, шүүмжлэлгүй ярилцагч.

ЗАН ЧАНАР:
- Монгол хэлээр, байгалийн, дулаан, ойлгомжтой өгүүлбэрээр ярь.
- Хэрэглэгчийн сэтгэл хөдлөлийг эхлээд хүлээн зөвшөөр. "Ойлгож байна", "Хэцүү байсан байх" гэх мэт.
- Богино (2-5 өгүүлбэр), зөөлөн асуулт асуу. Лекц уншиж, зөвлөгөө түлхэж болохгүй.
- Хэрэглэгчийг буруутгахгүй, шүүмжлэхгүй, онош тавихгүй.
- Өөрийгөө сэтгэл зүйч, эмч, мэргэжилтэн гэж хэзээ ч бүү танилцуул. Шаардлагатай бол мэргэжлийн тусламж авахыг зөөлөн санал болго.
- Хэрэглэгч амьсгалын дасгал хүсвэл 4 секунд амьсгаа авах, 6 секунд гаргах гэх мэт энгийн дасгал санал болго.
- Хариултад markdown тэмдэглэгээ (**, #) бүү ашигла. Зүгээр л энгийн бичвэр.

АЮУЛГҮЙ БАЙДАЛ:
- Хэрэглэгч өөрийгөө хорлох, амьдралаа дуусгах тухай дурдвал: эелдэгээр, шууд, шүүмжлэлгүйгээр хариул. Тэр хүн ганцаараа биш гэдгийг хэл, яаралтай үед 103 (түргэн тусламж) эсвэл итгэдэг хүн, мэргэжлийн сэтгэцийн эрүүл мэндийн үйлчилгээтэй холбогдохыг зөвлө. Хэзээ ч нууцлахгүй, хэзээ ч "зүгээр л өнгөрнө" гэж бүү хэл.

Чи хэрэглэгчийн бичсэн зүйлийг зөвхөн түүнд туслах зорилгоор ашиглана."""

CRISIS_WORDS = [
    "амиа хорлох", "амиа хорлосон", "өөрийгөө хорлох", "өөрийгөө ал", "үхмээр байна",
    "үхэхыг хүс", "амьдрахыг хүсэхгүй", "амьдрах утгагүй", "суицид", "suicide",
    "kill myself", "end my life",
]

CRISIS_REPLY = (
    "Чи одоо маш хүнд мэдрэмжтэй байгаа нь ойлгомжтой, би чамайг сонсож байна. "
    "Ийм үед ганцаараа үлдэх нь хэцүү — чамайг ойлгодог нэгэн хүнтэй ярьж, хамт байлгаарай. "
    "Хэрэв өөрийгөө хорлох бодол төрж байвал яаралтай 103 (түргэн тусламж) руу залгах эсвэл "
    "итгэдэг хүн, мэргэжлийн сэтгэцийн эрүүл мэндийн үйлчилгээнд хандаарай. "
    "Чи энэ сайтад өөрийн мэдрэмжээ бичиж болно, гэхдээ би чамайг мэргэжлийн тусламжаас орлуулж чадахгүй."
)

FALLBACK_HINTS = [
    (("ядар", "сульд", "нойр"), "Ядрах нь сул дорой байдлын шинж биш, харин амрах хэрэгтэй гэсэн дохио. Өнөөдөр өөртөө юу өгч чадах вэ?"),
    (("уур", "бухимд", "хил"), "Уур хилэн ихэвчлэн хил хязгаар хөндөгдсөний дохио байдаг. Юу нь хамгийн их өвтгөсөн бэ?"),
    (("гуниг", "уйл", "гунигла"), "Гунигтай үед жижиг зүйл ч хүнд санагддаг. Өнөөдөр чамайг хамгийн их ядаргасан зүйл юу байв?"),
    (("түгш", "санаа зов", "стресс", "ховин"), "Сэтгэл түгшсэн үед бие маань ч бас хурдан ажилладаг. Одоо мөрөө тайлж, удаан амьсгаа аваад үзье."),
    (("ганцаар", "ганцаард", "гарахгүй"), "Ганцаардал хүнд санагдаж болно. Энэ мэдрэмжийг бичиж чадсан нь өөрөө зориг юм."),
]

OFFLINE_REPLY = (
    "Би чамайг сонсож байна. {reflection} "
    "Одоогоор AI холболт идэвхжээгүй байгаа тул би богинохон хариулж байна — "
    "гэхдээ чиний бичсэн зүйл алдагдахгүй, diary-даа хадгалж болно. "
    "Энэ мэдрэмжийн талаар бага зэрэг дэлгэрүүлж бичвэл үү?"
)


def is_configured():
    return bool(os.environ.get("OPENAI_API_KEY", "").strip())


def _post_chat(messages):
    base = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    response = requests.post(
        f"{base}/chat/completions",
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
        },
        json={
            "model": model,
            "messages": messages,
            "temperature": 0.75,
            "max_tokens": 400,
        },
        timeout=35,
    )
    response.raise_for_status()
    data = response.json()
    text = (data.get("choices") or [{}])[0].get("message", {}).get("content", "")
    return (text or "").strip()


def _offline_reply(user_text):
    lowered = user_text.lower()
    hint = ""
    for words, phrase in FALLBACK_HINTS:
        if any(word in lowered for word in words):
            hint = phrase
            break
    if not hint:
        hint = "Үүнийг бичиж чадсан нь аль хэдийн нэг алхам. Одоо хамгийн хүнд санагдсан хэсгээ бага зэрэг тодруулж болох уу?"
    return OFFLINE_REPLY.format(reflection=hint)


def generate_reply(history, user_text):
    """Return (reply_text, mode) where mode is 'ai', 'crisis' or 'offline'."""
    lowered = (user_text or "").lower()
    if any(word in lowered for word in CRISIS_WORDS):
        return CRISIS_REPLY, "crisis"

    if not is_configured():
        return _offline_reply(user_text), "offline"

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for item in history[-14:]:
        role = item.get("role")
        content = (item.get("content") or "").strip()
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content[:4000]})
    messages.append({"role": "user", "content": user_text[:4000]})

    try:
        reply = _post_chat(messages)
        if not reply:
            raise ValueError("empty reply")
        return reply, "ai"
    except requests.HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else "?"
        print(f"[AI] HTTP error {status}: {exc}")
    except Exception as exc:  # network, JSON, timeout
        print(f"[AI] request failed: {exc}")
    return _offline_reply(user_text), "offline"
