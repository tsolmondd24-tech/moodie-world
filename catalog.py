"""MOODIE WORLD — theme, mood, sticker and shop item catalog.

Everything is defined in code so the catalog can be versioned, translated and
validated on the server. Art is described by small SVG shape descriptors that
static/js/art.js turns into characters, item thumbnails and room objects.
"""

THEMES = {
    "minimalist": {
        "key": "minimalist",
        "label": "Минималист",
        "tagline": "Чимээгүй, дулаан, цэвэрхэн",
        "description": "Крем, beige, бор өнгөөр бүтсэн тайван орон зай.",
        "swatch": ["#F5F0E8", "#E8DDCE", "#8B735E", "#44372F"],
        "room": {
            "wall": "#EFE7DB",
            "wall_alt": "#E8DDCE",
            "floor": "#D9C6AE",
            "floor_line": "#C7B197",
            "trim": "#B79E85",
            "accent": "#8B735E",
            "glow": "rgba(139,115,94,0.18)",
        },
    },
    "kawaii": {
        "key": "kawaii",
        "label": "Kawaii Color",
        "tagline": "Зөөлөн пастел, хөөрхөн мэдрэмж",
        "description": "Pastel pink, lavender, baby blue — дулаан, тоглоомон өнгө.",
        "swatch": ["#FDF0F5", "#F7D7E4", "#C9B6E4", "#AFD3EC"],
        "room": {
            "wall": "#FBEAF1",
            "wall_alt": "#F6DCE8",
            "floor": "#EBD6E4",
            "floor_line": "#DBBFD2",
            "trim": "#E7B6CC",
            "accent": "#E39BB7",
            "glow": "rgba(227,155,183,0.28)",
        },
    },
    "neon": {
        "key": "neon",
        "label": "Neon",
        "tagline": "Хар, нил ягаан, electric blue",
        "description": "Футуристик гэрэл, cyberpunk өрөө, gaming орчин.",
        "swatch": ["#0B0A12", "#1B1830", "#8A5CFF", "#3AE1FF"],
        "room": {
            "wall": "#12101E",
            "wall_alt": "#1A1730",
            "floor": "#0E0C18",
            "floor_line": "#241F3D",
            "trim": "#8A5CFF",
            "accent": "#3AE1FF",
            "glow": "rgba(58,225,255,0.35)",
        },
    },
    "oldmoney": {
        "key": "oldmoney",
        "label": "Old Money",
        "tagline": "Сонгодог, тансаг, тайван",
        "description": "Крем, бараан бор, оливийн ногоон, muted gold.",
        "swatch": ["#F3EFE3", "#D8CCB2", "#6B6A3F", "#3E3327"],
        "room": {
            "wall": "#EDE7D6",
            "wall_alt": "#E3DBC6",
            "floor": "#B9A483",
            "floor_line": "#A8906D",
            "trim": "#8A7550",
            "accent": "#B49A5E",
            "glow": "rgba(180,154,94,0.22)",
        },
    },
}

THEME_ORDER = ["minimalist", "kawaii", "neon", "oldmoney"]

MOODS = [
    {"key": "happy", "label": "Баяртай", "emoji": "😊", "color": "#E9C9A2"},
    {"key": "excited", "label": "Догдлосон", "emoji": "🤩", "color": "#E9B98C"},
    {"key": "loved", "label": "Хайртай", "emoji": "🥰", "color": "#E6B3B8"},
    {"key": "calm", "label": "Тайван", "emoji": "😌", "color": "#B9CBB3"},
    {"key": "normal", "label": "Хэвийн", "emoji": "🙂", "color": "#D9D2C5"},
    {"key": "sad", "label": "Гунигтай", "emoji": "😔", "color": "#A9B8CD"},
    {"key": "angry", "label": "Ууртай", "emoji": "😠", "color": "#D9A08B"},
    {"key": "anxious", "label": "Сэтгэл түгшсэн", "emoji": "😰", "color": "#C3B4D6"},
    {"key": "tired", "label": "Ядарсан", "emoji": "😴", "color": "#BFB6AE"},
]
MOOD_MAP = {m["key"]: m for m in MOODS}

STICKERS = [
    "✨", "🌙", "☁️", "🌸", "🍂", "☕️", "📚", "🕯️", "🐈", "💌", "🎧", "🌿",
    "⭐️", "🫧", "🍓", "🪴", "🌧️", "🧸", "💫", "🍯", "🦋", "🎀", "🕊️", "🌻",
]

CATEGORIES = [
    ("characters", "Баатрууд"),
    ("hairstyles", "Үс"),
    ("eyes", "Нүд"),
    ("clothes", "Хувцас"),
    ("shoes", "Гутал"),
    ("hats", "Малгай"),
    ("bags", "Цүнх"),
    ("accessories", "Аксессуар"),
    ("furniture", "Тавилга"),
    ("decorations", "Чимэглэл"),
]
CATEGORY_LABELS = dict(CATEGORIES)

# The avatar has eight visible slots; each maps to a catalog category.
SLOT_CATEGORY = {
    "character": "characters",
    "hair": "hairstyles",
    "eyes": "eyes",
    "clothes": "clothes",
    "shoes": "shoes",
    "hat": "hats",
    "bag": "bags",
    "accessory": "accessories",
}

# (name, price, shape, color, accent) for wearables / objects,
# (name, price, silhouette, skin, hair) for characters.
_RAW = {
    "minimalist": {
        "characters": [
            ("Энгийн баатар", 0, "classic", "#EFD7C3", "#6B5747"),
            ("Зөөлөн баатар", 500, "soft", "#EBCDB6", "#4A3C31"),
        ],
        "hairstyles": [
            ("Богино үс", 0, "short", "#6B5747", None),
            ("Боб үс", 40, "bob", "#4A3C31", None),
            ("Урт үс", 90, "long", "#8B6F52", None),
            ("Буржгар үс", 70, "curly", "#3E332C", None),
        ],
        "eyes": [
            ("Дугуй нүд", 0, "round", "#44372F", None),
            ("Зөөлөн нүд", 30, "soft", "#44372F", None),
            ("Болд нүд", 35, "bold", "#3A2E27", None),
            ("Нойрмог нүд", 45, "sleepy", "#44372F", None),
        ],
        "clothes": [
            ("Энгийн цамц", 0, "tee", "#FFFCF7", "#8B735E"),
            ("Сүлжмэл цамц", 60, "sweater", "#E8DDCE", "#8B735E"),
            ("Linen даашинз", 120, "dress", "#F5F0E8", "#B79E85"),
            ("Пальто", 140, "coat", "#8B735E", "#44372F"),
            ("Hoodie", 90, "hoodie", "#D6C6B2", "#44372F"),
            ("Комбинзон", 100, "overalls", "#C2AC94", "#FFFCF7"),
        ],
        "shoes": [
            ("Цагаан пүүз", 0, "sneakers", "#FFFCF7", "#D6C6B2"),
            ("Арьсан гутал", 65, "boots", "#8B735E", "#44372F"),
            ("Classic туфли", 75, "heels", "#44372F", "#B79E85"),
            ("Лофер", 80, "loafers", "#D6C6B2", "#44372F"),
        ],
        "hats": [
            ("Ribbon", 30, "bow", "#C2AC94", "#8B735E"),
            ("Cap", 45, "cap", "#E8DDCE", "#8B735E"),
            ("Beanie", 50, "beanie", "#B79E85", None),
            ("Beret", 55, "beret", "#8B735E", None),
        ],
        "bags": [
            ("Tote bag", 60, "tote", "#E8DDCE", "#8B735E"),
            ("Mini bag", 80, "mini", "#8B735E", "#44372F"),
            ("Crossbody", 95, "crossbody", "#44372F", "#B79E85"),
            ("Backpack", 110, "backpack", "#D6C6B2", "#8B735E"),
        ],
        "accessories": [
            ("Цагаан алчуур", 35, "scarf", "#FFFCF7", "#B79E85"),
            ("Нүдний шил", 40, "glasses", "#44372F", None),
            ("Ээмэг", 45, "earrings", "#B79E85", None),
            ("Зүүлт", 60, "necklace", "#8B735E", None),
            ("Бугуйвч", 70, "watch", "#44372F", "#FFFCF7"),
            ("Чихэвч", 80, "headphones", "#44372F", "#B79E85"),
        ],
        "furniture": [
            ("Модон ор", 0, "bed", "#D6C6B2", "#8B735E"),
            ("Ажлын ширээ", 70, "desk", "#B79E85", "#44372F"),
            ("Сандал", 45, "chair", "#D6C6B2", "#8B735E"),
            ("Буйдан", 150, "sofa", "#E8DDCE", "#8B735E"),
            ("Номын тавиур", 90, "shelf", "#B79E85", "#44372F"),
            ("Шалны чийдэн", 60, "lamp", "#FFFCF7", "#B79E85"),
            ("Ургамал", 40, "plant", "#8FA380", "#6B7A5E"),
            ("Хивс", 55, "rug", "#E8DDCE", "#C2AC94"),
            ("Жижиг ширээ", 65, "table", "#B79E85", "#44372F"),
        ],
        "decorations": [
            ("Лаа", 25, "candle", "#FFFCF7", "#B79E85"),
            ("Хүрээ", 30, "frame", "#FFFCF7", "#B79E85"),
            ("Ваар", 30, "vase", "#C2AC94", "#8B735E"),
            ("Ном", 35, "books", "#8B735E", "#44372F"),
            ("Гирлянд", 45, "garland", "#D6C6B2", "#B79E85"),
            ("Ханы цаг", 50, "clock", "#8B735E", "#FFFCF7"),
            ("Ханы зураг", 55, "poster", "#E8DDCE", "#8B735E"),
            ("Толь", 60, "mirror", "#FFFCF7", "#8B735E"),
        ],
    },
    "kawaii": {
        "characters": [
            ("Cute баатар", 0, "soft", "#F6DCCB", "#7A5566"),
            ("Ribbon баатар", 500, "petite", "#F3D2C4", "#5B4358"),
        ],
        "hairstyles": [
            ("Pigtail", 0, "pigtail", "#6B4A5A", None),
            ("Боб үс", 40, "bob", "#C77E95", None),
            ("Урт буржгар", 90, "wavy", "#8C5B72", None),
            ("Бөмбөлөг үс", 70, "bun", "#4E3A48", None),
        ],
        "eyes": [
            ("Том нүд", 0, "round", "#3D2B38", None),
            ("Зөөлөн нүд", 30, "soft", "#3D2B38", None),
            ("Од нүд", 35, "bold", "#3D2B38", None),
            ("Нойрмог", 45, "sleepy", "#3D2B38", None),
        ],
        "clothes": [
            ("Pastel цамц", 0, "tee", "#FBE4EE", "#E39BB7"),
            ("Baby blue цамц", 60, "sweater", "#CBE3F5", "#8FB8D6"),
            ("Plush hoodie", 90, "hoodie", "#E9C7F0", "#A98BC4"),
            ("Pinafore", 100, "overalls", "#E9C7F0", "#FFF9FC"),
            ("Ribbon даашинз", 120, "dress", "#F7D7E4", "#E39BB7"),
            ("Cardigan", 140, "coat", "#F7E3C8", "#E39BB7"),
        ],
        "shoes": [
            ("Цагаан пүүз", 0, "sneakers", "#FFF9FC", "#F2A9C4"),
            ("Mary Jane", 65, "heels", "#E39BB7", "#FFF9FC"),
            ("Plush гутал", 75, "boots", "#E9C7F0", "#A98BC4"),
            ("Лофер", 80, "loafers", "#CBE3F5", "#8FB8D6"),
        ],
        "hats": [
            ("Ribbon", 30, "bow", "#F2A9C4", "#FFF9FC"),
            ("Cap", 45, "cap", "#CBE3F5", "#8FB8D6"),
            ("Beret", 50, "beret", "#E9C7F0", None),
            ("Cat ear", 55, "cat", "#E39BB7", "#FBE4EE"),
        ],
        "bags": [
            ("Plushie bag", 60, "tote", "#FBE4EE", "#E39BB7"),
            ("Mini heart bag", 80, "mini", "#F2A9C4", "#FFF9FC"),
            ("Crossbody", 95, "crossbody", "#C9B6E4", "#FFF9FC"),
            ("Backpack", 110, "backpack", "#CBE3F5", "#8FB8D6"),
        ],
        "accessories": [
            ("Scarf", 35, "scarf", "#FBE4EE", "#F2A9C4"),
            ("Heart glasses", 40, "glasses", "#F2A9C4", None),
            ("Ээмэг", 45, "earrings", "#E9C7F0", None),
            ("Зүүлт", 60, "necklace", "#E39BB7", None),
            ("Бугуйвч", 70, "watch", "#F2A9C4", "#FFF9FC"),
            ("Headphones", 80, "headphones", "#C9B6E4", "#FFF9FC"),
        ],
        "furniture": [
            ("Pastel ор", 0, "bed", "#FBE4EE", "#E39BB7"),
            ("Plush сандал", 45, "chair", "#E9C7F0", "#A98BC4"),
            ("Heart хивс", 55, "rug", "#FBE4EE", "#F2A9C4"),
            ("Star чийдэн", 60, "lamp", "#FFF9FC", "#F2A9C4"),
            ("Цайны ширээ", 65, "table", "#F7E3C8", "#E39BB7"),
            ("Heart ширээ", 70, "desk", "#F7D7E4", "#E39BB7"),
            ("Тавиур", 90, "shelf", "#F7E3C8", "#E39BB7"),
            ("Cloud буйдан", 150, "sofa", "#CBE3F5", "#8FB8D6"),
            ("Ургамал", 40, "plant", "#AEDCC4", "#7FBFA0"),
        ],
        "decorations": [
            ("Лаа", 25, "candle", "#FBE4EE", "#F2A9C4"),
            ("Хүрээ", 30, "frame", "#FFF9FC", "#F2A9C4"),
            ("Ваар", 30, "vase", "#CBE3F5", "#8FB8D6"),
            ("Ном", 35, "books", "#C9B6E4", "#FFF9FC"),
            ("Garland", 45, "garland", "#F2A9C4", "#E9C7F0"),
            ("Цаг", 50, "clock", "#F2A9C4", "#FFF9FC"),
            ("Cute poster", 55, "poster", "#E9C7F0", "#A98BC4"),
            ("Толь", 60, "mirror", "#FFF9FC", "#F2A9C4"),
        ],
    },
    "neon": {
        "characters": [
            ("Кибер баатар", 0, "classic", "#D9C4B8", "#2B2440"),
            ("Neon runner", 500, "tall", "#C9B3A8", "#8A5CFF"),
        ],
        "hairstyles": [
            ("Neon боб", 0, "bob", "#8A5CFF", None),
            ("Bun", 40, "bun", "#2B2440", None),
            ("Spike", 70, "short", "#FF5FA2", None),
            ("Holo урт", 90, "long", "#3AE1FF", None),
        ],
        "eyes": [
            ("Neon нүд", 0, "bold", "#0B0A12", None),
            ("Holo нүд", 30, "round", "#0B0A12", None),
            ("Зөөлөн", 35, "soft", "#0B0A12", None),
            ("Visor", 45, "sleepy", "#0B0A12", None),
        ],
        "clothes": [
            ("Tech цамц", 0, "tee", "#1B1830", "#3AE1FF"),
            ("Grid suit", 60, "sweater", "#2A2550", "#2AE3A8"),
            ("Neon hoodie", 90, "hoodie", "#221E3A", "#3AE1FF"),
            ("Bomber", 100, "blazer", "#1B1830", "#8A5CFF"),
            ("Holo даашинз", 120, "dress", "#2A2550", "#8A5CFF"),
            ("Cyber jacket", 140, "coat", "#14121F", "#FF5FA2"),
        ],
        "shoes": [
            ("Neon sneaker", 0, "sneakers", "#1B1830", "#3AE1FF"),
            ("Combat boots", 65, "boots", "#14121F", "#FF5FA2"),
            ("Holo heels", 75, "heels", "#2A2550", "#8A5CFF"),
            ("Racer", 80, "loafers", "#1B1830", "#2AE3A8"),
        ],
        "hats": [
            ("Neon bow", 30, "bow", "#FF5FA2", "#3AE1FF"),
            ("LED cap", 45, "cap", "#1B1830", "#3AE1FF"),
            ("Beanie", 50, "beanie", "#2A2550", None),
            ("Visor", 55, "beret", "#14121F", "#8A5CFF"),
        ],
        "bags": [
            ("Tech tote", 60, "tote", "#1B1830", "#3AE1FF"),
            ("Mini holo bag", 80, "mini", "#2A2550", "#8A5CFF"),
            ("Crossbody", 95, "crossbody", "#14121F", "#FF5FA2"),
            ("Backpack", 110, "backpack", "#221E3A", "#2AE3A8"),
        ],
        "accessories": [
            ("Scarf", 35, "scarf", "#2A2550", "#FF5FA2"),
            ("Neon glasses", 40, "glasses", "#3AE1FF", None),
            ("LED ээмэг", 45, "earrings", "#FF5FA2", None),
            ("Holo зүүлт", 60, "necklace", "#8A5CFF", None),
            ("Smart watch", 70, "watch", "#14121F", "#2AE3A8"),
            ("Headset", 80, "headphones", "#1B1830", "#3AE1FF"),
        ],
        "furniture": [
            ("Gaming ор", 0, "bed", "#1F1B33", "#8A5CFF"),
            ("Ургамал", 40, "plant", "#2AE3A8", "#1B1830"),
            ("Gaming сандал", 45, "chair", "#221E3A", "#FF5FA2"),
            ("LED хивс", 55, "rug", "#221E3A", "#3AE1FF"),
            ("Neon чийдэн", 60, "lamp", "#2A2550", "#FF5FA2"),
            ("Console ширээ", 65, "table", "#14121F", "#8A5CFF"),
            ("Gaming ширээ", 70, "desk", "#14121F", "#3AE1FF"),
            ("Server тавиур", 90, "shelf", "#14121F", "#2AE3A8"),
            ("Neon буйдан", 150, "sofa", "#1B1830", "#8A5CFF"),
        ],
        "decorations": [
            ("LED лаа", 25, "candle", "#14121F", "#8A5CFF"),
            ("Neon frame", 30, "frame", "#1B1830", "#3AE1FF"),
            ("Ваар", 30, "vase", "#1B1830", "#2AE3A8"),
            ("Data books", 35, "books", "#221E3A", "#3AE1FF"),
            ("Neon garland", 45, "garland", "#2A2550", "#FF5FA2"),
            ("Ханы цаг", 50, "clock", "#1B1830", "#3AE1FF"),
            ("Cyber poster", 55, "poster", "#2A2550", "#FF5FA2"),
            ("Толь", 60, "mirror", "#14121F", "#8A5CFF"),
        ],
    },
    "oldmoney": {
        "characters": [
            ("Сонгодог баатар", 0, "tall", "#E8CFBA", "#4A3B2C"),
            ("Elegant heir", 500, "classic", "#E3C6AE", "#5A4632"),
        ],
        "hairstyles": [
            ("Sleek", 0, "sleek", "#4A3B2C", None),
            ("Low bun", 40, "bun", "#3E3327", None),
            ("Short", 70, "short", "#5A4632", None),
            ("Wavy", 90, "wavy", "#6B5540", None),
        ],
        "eyes": [
            ("Classic нүд", 0, "soft", "#3E3327", None),
            ("Болд", 30, "bold", "#3E3327", None),
            ("Зөөлөн", 35, "round", "#3E3327", None),
            ("Нойрмог", 45, "sleepy", "#3E3327", None),
        ],
        "clothes": [
            ("Цагаан цамц", 0, "tee", "#FBF8F0", "#B49A5E"),
            ("Knitted", 60, "sweater", "#D8CCB2", "#6B6A3F"),
            ("Vest", 100, "overalls", "#4A5A46", "#EFE7D6"),
            ("Silk даашинз", 120, "dress", "#EFE7D6", "#B49A5E"),
            ("Blazer", 140, "blazer", "#3E3327", "#B49A5E"),
            ("Trench coat", 140, "coat", "#7A6A50", "#3E3327"),
        ],
        "shoes": [
            ("Leather loafers", 0, "loafers", "#3E3327", "#B49A5E"),
            ("Riding boots", 65, "boots", "#5A4632", "#3E3327"),
            ("Classic heels", 75, "heels", "#3E3327", "#B49A5E"),
            ("Sneakers", 80, "sneakers", "#EFE7D6", "#B49A5E"),
        ],
        "hats": [
            ("Silk bow", 30, "bow", "#6B6A3F", "#B49A5E"),
            ("Wool cap", 45, "beanie", "#7A6A50", None),
            ("Panama", 50, "cap", "#D8CCB2", None),
            ("Beret", 55, "beret", "#3E3327", "#B49A5E"),
        ],
        "bags": [
            ("Vintage bag", 60, "mini", "#5A4632", "#B49A5E"),
            ("Leather tote", 80, "tote", "#3E3327", "#B49A5E"),
            ("Crossbody", 95, "crossbody", "#6B6A3F", "#B49A5E"),
            ("Weekend bag", 110, "backpack", "#4A3B2C", "#B49A5E"),
        ],
        "accessories": [
            ("Silk scarf", 35, "scarf", "#EFE7D6", "#6B6A3F"),
            ("Reading glasses", 40, "glasses", "#3E3327", None),
            ("Pearl earrings", 45, "earrings", "#EFE7D6", None),
            ("Gold necklace", 60, "necklace", "#B49A5E", None),
            ("Watch", 70, "watch", "#B49A5E", "#3E3327"),
            ("Headphones", 80, "headphones", "#3E3327", "#B49A5E"),
        ],
        "furniture": [
            ("Dark wood bed", 0, "bed", "#4A3B2C", "#B49A5E"),
            ("Ургамал", 40, "plant", "#5F6B4A", "#3E3327"),
            ("Tufted chair", 45, "chair", "#6B6A3F", "#D8CCB2"),
            ("Persian хивс", 55, "rug", "#7A6A50", "#B49A5E"),
            ("Brass lamp", 60, "lamp", "#EFE7D6", "#B49A5E"),
            ("Coffee table", 65, "table", "#4A3B2C", "#B49A5E"),
            ("Writing desk", 70, "desk", "#5A4632", "#B49A5E"),
            ("Library shelf", 90, "shelf", "#3E3327", "#B49A5E"),
            ("Chesterfield", 150, "sofa", "#4A5A46", "#B49A5E"),
        ],
        "decorations": [
            ("Brass candle", 25, "candle", "#EFE7D6", "#B49A5E"),
            ("Gold frame", 30, "frame", "#EFE7D6", "#B49A5E"),
            ("Vase", 30, "vase", "#6B6A3F", "#B49A5E"),
            ("Leather books", 35, "books", "#5A4632", "#B49A5E"),
            ("Garland", 45, "garland", "#D8CCB2", "#B49A5E"),
            ("Pocket watch", 50, "clock", "#B49A5E", "#3E3327"),
            ("Oil painting", 55, "poster", "#4A5A46", "#B49A5E"),
            ("Antique mirror", 60, "mirror", "#EFE7D6", "#B49A5E"),
        ],
    },
}

# Category used by the "eyes" slot, it is not sold in the shop separately.
SHOP_CATEGORIES = [
    ("characters", "Баатрууд"),
    ("clothes", "Хувцас"),
    ("hairstyles", "Үс"),
    ("hats", "Малгай"),
    ("bags", "Цүнх"),
    ("accessories", "Аксессуар"),
    ("shoes", "Гутал"),
    ("furniture", "Тавилга"),
    ("decorations", "Чимэглэл"),
]


CATEGORY_PREFIX = {
    "characters": "char",
    "hairstyles": "hair",
    "eyes": "eyes",
    "clothes": "cloth",
    "shoes": "shoe",
    "hats": "hat",
    "bags": "bag",
    "accessories": "acc",
    "furniture": "fur",
    "decorations": "dec",
}


def _build():
    items = {}
    for theme, cats in _RAW.items():
        for cat, rows in cats.items():
            for index, row in enumerate(rows, start=1):
                name, price, shape, color, accent = row
                item_id = f"{theme[:3]}-{CATEGORY_PREFIX[cat]}-{index:02d}"
                item = {
                    "id": item_id,
                    "theme": theme,
                    "cat": cat,
                    "name": name,
                    "price": price,
                    "art": {"shape": shape, "color": color or "#D9D2C5", "accent": accent or color or "#8B735E"},
                }
                # Characters carry skin + hair colours instead of color/accent.
                if cat == "characters":
                    item["art"] = {"shape": shape, "skin": color, "hair": accent, "color": color, "accent": accent}
                items[item_id] = item
    return items


ITEMS = _build()
ITEMS_BY_THEME = {t: {c: [] for c in CATEGORY_LABELS} for t in THEME_ORDER}
for _item in ITEMS.values():
    ITEMS_BY_THEME[_item["theme"]][_item["cat"]].append(_item)
for _theme in ITEMS_BY_THEME:
    for _cat in ITEMS_BY_THEME[_theme]:
        ITEMS_BY_THEME[_theme][_cat].sort(key=lambda i: (i["price"], i["name"]))

# The free starter item for each avatar slot, per theme.
DEFAULT_AVATAR = {}
for _theme in THEME_ORDER:
    DEFAULT_AVATAR[_theme] = {}
    for _slot, _cat in SLOT_CATEGORY.items():
        free = [i for i in ITEMS_BY_THEME[_theme][_cat] if i["price"] == 0]
        DEFAULT_AVATAR[_theme][_slot] = free[0]["id"] if free else None


def get_item(item_id):
    return ITEMS.get(item_id)


def theme_items(theme, cat=None):
    if theme not in ITEMS_BY_THEME:
        return []
    if cat:
        return ITEMS_BY_THEME[theme].get(cat, [])
    result = []
    for key, _label in CATEGORIES:
        result.extend(ITEMS_BY_THEME[theme][key])
    return result


def default_avatar(theme):
    return dict(DEFAULT_AVATAR.get(theme, DEFAULT_AVATAR["minimalist"]))


def normalize_avatar(theme, raw):
    """Merge a stored avatar with that theme's defaults, dropping unknown ids."""
    base = default_avatar(theme)
    if isinstance(raw, dict):
        for slot, cat in SLOT_CATEGORY.items():
            item_id = raw.get(slot)
            item = ITEMS.get(item_id)
            if item and item["cat"] == cat and item["theme"] == theme:
                base[slot] = item_id
    return base
