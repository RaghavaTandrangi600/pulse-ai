"""Category + topic classification used by both the seed loader and live refresh."""
import re

CATEGORIES = ["AI", "Security", "Startups", "Hardware", "Dev Tools", "Space", "Policy", "Science", "Gadgets"]

CAT_RULES = {
 "AI": ["ai ", "artificial intelligence", "machine learning", "llm", "language model", "gemini", "chatgpt", "openai",
        "anthropic", "neural", "deep learning", "model", "agentic", "inference", "training data", "diffusion", "copilot",
        "claude", "llama", "transformer", "tts", "prompt"],
 "Security": ["security", "hack", "breach", "ransomware", "malware", "vulnerab", "exploit", "phishing", "cyber", "cve-",
              "zero-day", "attacker", "encryption", "password", "fraud", "surveillance", "jailbreak"],
 "Startups": ["startup", "funding", "raises", "series a", "series b", "valuation", "acquisition", "acquires", "ipo",
              "venture", "seed round", "investor", "unicorn"],
 "Hardware": ["chip", "semiconductor", "processor", "laptop", "iphone", "pixel", "galaxy", "gpu", "nvidia", "amd",
              "intel", "arm ", "tsmc", "smartphone", "tablet", "headset", "sensor", "battery", "console"],
 "Dev Tools": ["developer", "github", "open source", "open-source", "api", "framework", "python", "javascript",
               "typescript", "rust", "kubernetes", "compiler", "sdk", "database", "cli", "npm", "docker"],
 "Space": ["spacex", "nasa", "satellite", "rocket", "orbit", "moon", "mars", "astronom", "telescope", "space station"],
 "Policy": ["regulat", "law", "court", "lawsuit", "antitrust", "ban ", "government", "senate", "eu ", "policy", "ftc",
            "privacy law", "tariff"],
 "Science": ["research", "study", "scientist", "climate", "biotech", "quantum", "physics", "discovery", "gene",
             "protein", "fusion"],
 "Gadgets": ["app ", "review", "best ", "deal", "price", "streaming", "game", "playstation", "xbox", "nintendo",
             "camera", "tv ", "headphone", "wearable", "carplay", "android"],
}

TOPIC_RULES = {
 "OpenAI": ["openai", "chatgpt", "gpt-5", "gpt-4", "sam altman", "sora"],
 "Google": ["google", "alphabet", "gemini", "android", "pixel", "deepmind", "youtube"],
 "Apple": ["apple", "iphone", "ipad", "macos", "siri", "app store", "macbook"],
 "Microsoft": ["microsoft", "windows", "azure", "copilot", "xbox"],
 "Nvidia": ["nvidia", "cuda", "blackwell", "geforce"],
 "Meta": ["meta", "facebook", "instagram", "whatsapp", "llama"],
 "Amazon": ["amazon", "aws", "alexa"],
 "Anthropic": ["anthropic", "claude"],
 "Cybersecurity": ["security", "hack", "breach", "ransomware", "malware", "vulnerab", "exploit", "phishing", "cyber", "attacker"],
 "Chips": ["chip", "semiconductor", "tsmc", "fab", "wafer", "lithography", "processor"],
 "Robotics": ["robot", "humanoid", "autonomous", "drone", "self-driving", "waymo"],
 "Climate Tech": ["climate", "emission", "solar", "battery", "electric vehicle", "grid", "carbon"],
 "Space": ["spacex", "nasa", "rocket", "satellite", "orbit", "moon", "mars"],
 "Quantum": ["quantum"],
 "Policy": ["regulat", "lawsuit", "court", "antitrust", "senate", "ftc", "ban"],
 "Open Source": ["open source", "open-source", "github", "linux"],
 "Crypto": ["bitcoin", "crypto", "blockchain", "ethereum"],
 "Gaming": ["playstation", "xbox", "nintendo", "steam", "game"],
}

TOPICS = list(TOPIC_RULES.keys())


def classify(text):
    t = " " + (text or "").lower() + " "
    scores = {c: sum(t.count(k) for k in kws) for c, kws in CAT_RULES.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else "Gadgets"


def topics_for(title, description, body=""):
    t = " " + (title or "").lower() + " "
    d = " " + (description or "").lower() + " "
    b = " " + (body or "")[:3000].lower() + " "
    scores = {}
    for name, kws in TOPIC_RULES.items():
        s = sum(t.count(w) * 5 + d.count(w) * 3 + b.count(w) * 0.3 for w in kws)
        if s > 0:
            scores[name] = s
    ranked = sorted(scores.items(), key=lambda kv: -kv[1])
    picked = [k for k, v in ranked if v >= 5][:3]
    if not picked and ranked:
        picked = [ranked[0][0]]
    return picked
