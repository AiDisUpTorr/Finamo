#!/usr/bin/env python3
"""
Finamo Animated Glassmorphic README Generator
---------------------------------------------
Generates:
  1. assets/finamo-*.svg        — 7 animated dark-glassmorphic SVG components
                                  (obsidian grid, translucent glass cards, glossy
                                  borders, drifting currency orbs, glowing arcs,
                                  flowing connectors, sheen sweeps).
  2. README.md                  — Full GitHub README referencing the live UI
                                  preview, About Finamo, 4-row Monolithic
                                  Architecture Infrastructure, Agentic Coding
                                  Workflow (Visual Studio Code + Prompt History +
                                  IMPLEMENTATION.md), Roadmap, and Quick Start.
  3. readme_preview.html (opt.) — Interactive browser preview using real CSS
                                  backdrop-filter glassmorphism and JS 3D tilt,
                                  generated when passing --preview.

Zero external dependencies (Python 3.9+ stdlib only).

Usage:
  python3 generate_finamo_readme.py
  python3 generate_finamo_readme.py --live-url https://your-app.vercel.app --screenshot ~/Downloads/image_e0ad76.jpg
  python3 generate_finamo_readme.py --preview
"""

from __future__ import annotations

import argparse
import html as _html
import shutil
import xml.etree.ElementTree as ET
from pathlib import Path

# ==============================================================================
# DEFAULT CONFIG (override via CLI flags or edit here)
# ==============================================================================
DEFAULT_REPO_URL = "https://github.com/AiDisUpTorr/Finamo"
DEFAULT_AUTHOR = "Vedant Chadha (@AiDisUpTorr)"
DEFAULT_SCREENSHOT_NAME = "finamo-ui-preview.jpg"

FONT_SANS = (
    "Inter, 'Segoe UI', Roboto, 'Helvetica Neue', "
    "'Liberation Sans', 'DejaVu Sans', Arial, sans-serif"
)
FONT_MONO = (
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "
    "'DejaVu Sans Mono', monospace"
)


# ==============================================================================
# SVG DESIGN SYSTEM (OBSIDIAN GRID + FROSTED GLASS + CSS KEYFRAMES)
# ==============================================================================
def shared_defs(uid: str, w: int, h: int, extra_defs: str = "") -> str:
    return f"""
  <defs>
    <linearGradient id="{uid}-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#050914"/>
      <stop offset="50%" stop-color="#091124"/>
      <stop offset="100%" stop-color="#070d1c"/>
    </linearGradient>

    <pattern id="{uid}-grid" width="38" height="38" patternUnits="userSpaceOnUse">
      <path d="M 38 0 L 0 0 0 38" fill="none" stroke="#223456" stroke-width="0.7" stroke-opacity="0.44"/>
    </pattern>
    <pattern id="{uid}-grid-major" width="190" height="190" patternUnits="userSpaceOnUse">
      <path d="M 190 0 L 0 0 0 190" fill="none" stroke="#2e4a7d" stroke-width="0.9" stroke-opacity="0.34"/>
    </pattern>

    <radialGradient id="{uid}-grid-mask-grad" cx="50%" cy="50%" r="65%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="72%" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.10"/>
    </radialGradient>
    <mask id="{uid}-grid-mask">
      <rect width="{w}" height="{h}" fill="url(#{uid}-grid-mask-grad)"/>
    </mask>

    <!-- Ambient nebula glows shining behind translucent glass cards -->
    <radialGradient id="{uid}-glow-blue" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#2563eb" stop-opacity="0.30"/>
      <stop offset="55%" stop-color="#1d4ed8" stop-opacity="0.09"/>
      <stop offset="100%" stop-color="#0b1222" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="{uid}-glow-emerald" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.28"/>
      <stop offset="55%" stop-color="#059669" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#0b1222" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="{uid}-glow-gold" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#d4b483" stop-opacity="0.22"/>
      <stop offset="60%" stop-color="#a17c42" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#0b1222" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="{uid}-glow-violet" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#6366f1" stop-opacity="0.22"/>
      <stop offset="60%" stop-color="#4338ca" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#0b1222" stop-opacity="0"/>
    </radialGradient>

    <!-- Frosted translucent glass card fills -->
    <linearGradient id="{uid}-glass" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#182744" stop-opacity="0.68"/>
      <stop offset="48%" stop-color="#0e182d" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#09101f" stop-opacity="0.76"/>
    </linearGradient>
    <linearGradient id="{uid}-glass-deep" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#14223d" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#080e1c" stop-opacity="0.82"/>
    </linearGradient>
    <linearGradient id="{uid}-glass-accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f293a" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#091624" stop-opacity="0.70"/>
    </linearGradient>
    <linearGradient id="{uid}-glass-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b2b29" stop-opacity="0.70"/>
      <stop offset="100%" stop-color="#07171c" stop-opacity="0.74"/>
    </linearGradient>

    <!-- Glossy metallic/glass hairline borders -->
    <linearGradient id="{uid}-border" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#9cc0ff" stop-opacity="0.46"/>
      <stop offset="35%" stop-color="#60a5fa" stop-opacity="0.18"/>
      <stop offset="70%" stop-color="#34d399" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.24"/>
    </linearGradient>
    <linearGradient id="{uid}-border-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6ee7b7" stop-opacity="0.54"/>
      <stop offset="50%" stop-color="#10b981" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.26"/>
    </linearGradient>
    <linearGradient id="{uid}-border-gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e5cc9c" stop-opacity="0.56"/>
      <stop offset="50%" stop-color="#b89862" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#60a5fa" stop-opacity="0.20"/>
    </linearGradient>
    <linearGradient id="{uid}-border-violet" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#c4b5fd" stop-opacity="0.52"/>
      <stop offset="55%" stop-color="#6366f1" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.24"/>
    </linearGradient>

    <linearGradient id="{uid}-sheen-line" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="50%" stop-color="#e2eeff" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>

    <linearGradient id="{uid}-sweep" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="45%" stop-color="#c7e0ff" stop-opacity="0.035"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.08"/>
      <stop offset="55%" stop-color="#c7e0ff" stop-opacity="0.035"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>

    <radialGradient id="{uid}-orb" cx="32%" cy="28%" r="68%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.24"/>
      <stop offset="45%" stop-color="#6488c4" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="#0b1326" stop-opacity="0.18"/>
    </radialGradient>

    <linearGradient id="{uid}-line-emerald" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="50%" stop-color="#10b981"/>
      <stop offset="100%" stop-color="#34d399"/>
    </linearGradient>
    <linearGradient id="{uid}-line-gold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#e7d0a6"/>
      <stop offset="100%" stop-color="#9cc0ff"/>
    </linearGradient>

    <filter id="{uid}-shadow" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#02050c" flood-opacity="0.52"/>
    </filter>
    <filter id="{uid}-softglow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="2.4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    {extra_defs}
  </defs>
  <style><![CDATA[
    .float-a {{ animation: floatA 6.5s ease-in-out infinite; }}
    .float-b {{ animation: floatB 8.2s ease-in-out infinite; }}
    .float-c {{ animation: floatC 7.4s ease-in-out infinite; }}
    .pulse-dot {{ animation: pulseDot 2.1s ease-in-out infinite; }}
    .dash-flow {{ stroke-dasharray: 7 7; animation: dashMove 1.8s linear infinite; }}
    .dash-flow-slow {{ stroke-dasharray: 10 8; animation: dashMove 3.2s linear infinite; }}
    .spin-slow {{ transform-box: fill-box; transform-origin: center; animation: spin360 14s linear infinite; }}
    .sheen-sweep {{ animation: sweepX 8.5s ease-in-out infinite; }}
    .glow-breath {{ animation: glowOpacity 4.8s ease-in-out infinite; }}
    .cursor-blink {{ animation: blink 1.1s steps(2, start) infinite; }}
    @keyframes floatA {{
      0%, 100% {{ transform: translateY(0px); }}
      50% {{ transform: translateY(-9px); }}
    }}
    @keyframes floatB {{
      0%, 100% {{ transform: translateY(0px) translateX(0px); }}
      50% {{ transform: translateY(8px) translateX(4px); }}
    }}
    @keyframes floatC {{
      0%, 100% {{ transform: translateY(0px) translateX(0px); }}
      50% {{ transform: translateY(-7px) translateX(-4px); }}
    }}
    @keyframes pulseDot {{
      0%, 100% {{ opacity: 1; }}
      50% {{ opacity: 0.32; }}
    }}
    @keyframes blink {{
      0%, 49% {{ opacity: 1; }}
      50%, 100% {{ opacity: 0.15; }}
    }}
    @keyframes dashMove {{
      to {{ stroke-dashoffset: -28; }}
    }}
    @keyframes spin360 {{
      from {{ transform: rotate(0deg); }}
      to {{ transform: rotate(360deg); }}
    }}
    @keyframes sweepX {{
      0% {{ transform: translateX(-380px); opacity: 0; }}
      18% {{ opacity: 1; }}
      60% {{ transform: translateX(1480px); opacity: 1; }}
      100% {{ transform: translateX(1480px); opacity: 0; }}
    }}
    @keyframes glowOpacity {{
      0%, 100% {{ opacity: 0.88; }}
      50% {{ opacity: 0.46; }}
    }}
    @media (prefers-reduced-motion: reduce) {{
      * {{ animation: none !important; }}
    }}
  ]]></style>
"""


def esc(text: str) -> str:
    return _html.escape(text, quote=False)


def txt(
    x: float,
    y: float,
    content: str,
    size: float = 12,
    weight: int = 400,
    fill: str = "#f8fafc",
    anchor: str = "start",
    mono: bool = False,
    ls: float | None = None,
) -> str:
    ff = FONT_MONO if mono else FONT_SANS
    ls_attr = f' letter-spacing="{ls}"' if ls is not None else ""
    return (
        f'<text x="{x}" y="{y}" text-anchor="{anchor}" '
        f'font-family="{ff}" font-size="{size}" font-weight="{weight}" '
        f'fill="{fill}"{ls_attr}>{content}</text>'
    )


def orb(uid: str, cx: float, cy: float, r: float, sym: str, cls: str = "float-a", op: float = 0.68) -> str:
    fs = int(r * 0.96)
    return f"""
  <g class="{cls}" opacity="{op}">
    <circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#{uid}-orb)" stroke="#93c5fd" stroke-opacity="0.26" stroke-width="1"/>
    {txt(cx, round(cy + fs * 0.35, 1), sym, size=fs, weight=600, fill="#dce6f5", anchor="middle")}
  </g>"""


def canvas_bg(uid: str, w: int, h: int, rx: int = 20) -> str:
    return f"""
  <rect x="1" y="1" width="{w-2}" height="{h-2}" rx="{rx}" fill="url(#{uid}-bg)" stroke="url(#{uid}-border)" stroke-width="1.2"/>
  <g mask="url(#{uid}-grid-mask)">
    <rect x="1" y="1" width="{w-2}" height="{h-2}" rx="{rx}" fill="url(#{uid}-grid)"/>
    <rect x="1" y="1" width="{w-2}" height="{h-2}" rx="{rx}" fill="url(#{uid}-grid-major)"/>
  </g>"""


def glass_card(uid: str, x: float, y: float, w: float, h: float, rx: int = 16, fill: str = "glass", border: str = "border") -> str:
    return f"""
  <g filter="url(#{uid}-shadow)">
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="url(#{uid}-{fill})" stroke="url(#{uid}-{border})" stroke-width="1.15"/>
    <line x1="{x+rx}" y1="{y+0.8}" x2="{x+w-rx}" y2="{y+0.8}" stroke="url(#{uid}-sheen-line)" stroke-width="1"/>
  </g>"""


def pill(
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    dot_color: str | None = None,
    text_color: str = "#e2e8f0",
    bg: str = "#0f1d36",
    border: str = "#3b598a",
    font_size: float = 9.5,
    letter_spacing: float = 1.0,
    pulse: bool = False,
) -> str:
    tx = round(x + w / 2 + (6 if dot_color else 0), 1)
    dot_el = ""
    if dot_color:
        pcls = ' class="pulse-dot"' if pulse else ""
        dot_el = f'<circle cx="{x + 14}" cy="{y + h / 2}" r="3.4" fill="{dot_color}"{pcls}/>'
    return f"""
  <g>
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{round(h/2, 1)}" fill="{bg}" fill-opacity="0.82" stroke="{border}" stroke-opacity="0.62" stroke-width="1"/>
    {dot_el}
    {txt(tx, round(y + h / 2 + 3.4, 1), text, size=font_size, weight=700, fill=text_color, anchor="middle", ls=letter_spacing)}
  </g>"""


def finamo_logo(cx: float, cy: float, s: float = 1.0) -> str:
    pts = [(0, -14), (12, -7), (12, 7), (0, 14), (-12, 7), (-12, -7)]
    poly = " ".join(f"{cx + px*s:.1f},{cy + py*s:.1f}" for px, py in pts)
    return f"""
  <g>
    <polygon points="{poly}" fill="#0c203f" stroke="#60a5fa" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M {cx:.1f} {cy:.1f} L {cx:.1f} {cy-14*s:.1f} M {cx:.1f} {cy:.1f} L {cx+12*s:.1f} {cy-7*s:.1f} M {cx:.1f} {cy:.1f} L {cx-12*s:.1f} {cy-7*s:.1f} M {cx:.1f} {cy:.1f} L {cx:.1f} {cy+14*s:.1f}" stroke="#93c5fd" stroke-width="1.35" stroke-linecap="round"/>
    <path d="M {cx-6*s:.1f} {cy+2*s:.1f} L {cx:.1f} {cy-4*s:.1f} L {cx+6*s:.1f} {cy+2*s:.1f}" fill="none" stroke="#34d399" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>"""


def sweep_overlay(uid: str, h: int) -> str:
    return f'<rect x="-360" y="0" width="240" height="{h}" fill="url(#{uid}-sweep)" transform="skewX(-16)" class="sheen-sweep"/>'


# ==============================================================================
# 7 SVG BUILDERS
# ==============================================================================
def build_hero() -> str:
    uid, w, h = "hr", 1100, 300
    extra = f'<clipPath id="{uid}-clip"><rect x="1" y="1" width="{w-2}" height="{h-2}" rx="20"/></clipPath>'
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Finamo — Let Money Work For You">
{shared_defs(uid, w, h, extra)}
  {canvas_bg(uid, w, h, 20)}
  <g clip-path="url(#{uid}-clip)">
    <ellipse cx="210" cy="115" rx="340" ry="220" fill="url(#{uid}-glow-blue)" class="glow-breath"/>
    <ellipse cx="890" cy="185" rx="330" ry="210" fill="url(#{uid}-glow-emerald)" class="glow-breath"/>
    <ellipse cx="550" cy="285" rx="300" ry="120" fill="url(#{uid}-glow-gold)" opacity="0.65"/>

    {orb(uid, 92, 132, 24, "₹", "float-a", 0.74)}
    {orb(uid, 178, 224, 18, "€", "float-b", 0.60)}
    {orb(uid, 290, 96, 15, "£", "float-c", 0.48)}
    {orb(uid, 995, 118, 23, "$", "float-b", 0.72)}
    {orb(uid, 920, 222, 19, "¥", "float-a", 0.60)}
    {orb(uid, 815, 88, 15, "₹", "float-c", 0.48)}
    {orb(uid, 1042, 238, 14, "€", "float-c", 0.44)}

    {glass_card(uid, 220, 22, 660, 44, rx=22, fill="glass", border="border")}
    {finamo_logo(254, 44, 0.92)}
    {txt(276, 49, "Finamo", size=15.5, weight=700, fill="#f8fafc", ls=0.2)}
    {txt(415, 48.5, "EBI Rule", size=12, weight=500, fill="#a8b8d0")}
    {txt(498, 48.5, "Web &amp; Mobile", size=12, weight=500, fill="#a8b8d0")}
    {txt(612, 48.5, "Privacy-First", size=12, weight=500, fill="#a8b8d0")}
    {pill(716, 31, 146, 26, "PLATFORM READY", dot_color="#34d399", text_color="#6ee7b7", bg="#062922", border="#10b981", font_size=9.2, letter_spacing=0.9, pulse=True)}

    {pill(416, 86, 268, 26, "EXPENSE · BUDGET · INVEST", dot_color="#e5cc9c", text_color="#edd9b0", bg="#1f1b14", border="#c9ab73", font_size=9.8, letter_spacing=1.4)}

    {txt(550, 168, "Finamo", size=60, weight=800, fill="#ffffff", anchor="middle", ls=-1.2)}
    {txt(550, 204, "Let Money Work For You", size=22, weight=700, fill=f"url(#{uid}-line-gold)", anchor="middle", ls=0.2)}
    {txt(550, 232, "Personal Finance, Cash-Flow Discipline &amp; Net-Worth Intelligence · Multi-Currency (₹ $ € £ ¥)", size=13.2, weight=400, fill="#b0c0d8", anchor="middle")}

    {pill(256, 250, 174, 26, "FASTAPI + EXPO 58", dot_color="#38bdf8", text_color="#bae6fd", bg="#0a1f36", border="#38bdf8", font_size=9.3, letter_spacing=0.8)}
    {pill(444, 250, 212, 26, "MONOLITHIC ARCHITECTURE", dot_color="#a78bfa", text_color="#ddd6fe", bg="#1a1738", border="#8b5cf6", font_size=9.3, letter_spacing=0.8)}
    {pill(670, 250, 174, 26, "ZERO BANK SCRAPING", dot_color="#34d399", text_color="#a7f3d0", bg="#072722", border="#10b981", font_size=9.3, letter_spacing=0.8)}

    {sweep_overlay(uid, h)}
  </g>
</svg>"""


def build_ui_frame_top(live_url: str) -> str:
    uid, w, h = "bf", 1100, 48
    display_url = live_url.replace("https://", "").replace("http://", "").rstrip("/")
    path_d = f"M 1 18 Q 1 1 18 1 L {w-18} 1 Q {w-1} 1 {w-1} 18 L {w-1} {h} L 1 {h} Z"
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Finamo Deployed UI Browser Frame">
{shared_defs(uid, w, h)}
  <path d="{path_d}" fill="#070d1c"/>
  <path d="{path_d}" fill="url(#{uid}-glass)" stroke="url(#{uid}-border)" stroke-width="1.2"/>
  <g mask="url(#{uid}-grid-mask)" opacity="0.7">
    <path d="{path_d}" fill="url(#{uid}-grid)"/>
  </g>
  <line x1="18" y1="1.5" x2="{w-18}" y2="1.5" stroke="url(#{uid}-sheen-line)" stroke-width="1"/>
  <circle cx="28" cy="24" r="5.5" fill="#fb7185" fill-opacity="0.88"/>
  <circle cx="48" cy="24" r="5.5" fill="#fbbf24" fill-opacity="0.88"/>
  <circle cx="68" cy="24" r="5.5" fill="#34d399" fill-opacity="0.88"/>
  <rect x="225" y="10" width="650" height="28" rx="14" fill="#050a16" fill-opacity="0.92" stroke="#3b598a" stroke-opacity="0.62" stroke-width="1"/>
  <circle cx="246" cy="24" r="3.6" fill="#34d399" class="pulse-dot"/>
  {txt(550, 28, f"{esc(display_url)}  ·  Click Preview Below to Launch UI", size=11.1, weight=500, fill="#d1dce9", anchor="middle", mono=True)}
  {pill(918, 12, 160, 24, "INTERACTIVE LINK", dot_color="#38bdf8", text_color="#bae6fd", bg="#0a223b", border="#38bdf8", font_size=9.1, letter_spacing=0.9, pulse=True)}
</svg>"""


def build_about() -> str:
    uid, w, h = "ab", 1100, 618
    extra = f'<clipPath id="{uid}-clip"><rect x="1" y="1" width="{w-2}" height="{h-2}" rx="20"/></clipPath>'
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="About Finamo — Problem, EBI Solution, Target Users, Reliability and Data Safety">
{shared_defs(uid, w, h, extra)}
  {canvas_bg(uid, w, h, 20)}
  <g clip-path="url(#{uid}-clip)">
    <ellipse cx="140" cy="140" rx="280" ry="220" fill="url(#{uid}-glow-blue)" class="glow-breath"/>
    <ellipse cx="940" cy="430" rx="340" ry="250" fill="url(#{uid}-glow-emerald)" class="glow-breath"/>
    <ellipse cx="560" cy="270" rx="300" ry="180" fill="url(#{uid}-glow-gold)" opacity="0.5"/>

    {orb(uid, 1044, 68, 18, "₹", "float-a", 0.58)}
    {orb(uid, 18, 424, 13, "$", "float-b", 0.44)}
    {orb(uid, 1082, 360, 12, "£", "float-c", 0.44)}

    {pill(38, 26, 152, 24, "ABOUT FINAMO", dot_color="#e5cc9c", text_color="#edd9b0", bg="#1f1b14", border="#c9ab73", font_size=9.8, letter_spacing=1.3)}
    {txt(38, 80, "Turning Passive Expense Logs Into Active Wealth Discipline", size=24.5, weight=800, fill="#f8fafc", ls=-0.4)}
    {txt(38, 102, "A privacy-first personal finance command center connecting daily cash flow, proactive guardrails, and net-worth balance.", size=12.2, weight=400, fill="#9eb0c9")}

    {glass_card(uid, 38, 120, 502, 148, rx=16, fill="glass", border="border")}
    {pill(58, 136, 188, 22, "REAL-WORLD PROBLEM", dot_color="#fb7185", text_color="#fecdd3", bg="#2c121b", border="#fb7185", font_size=9.1, letter_spacing=1.0)}
    <circle cx="64" cy="180" r="3" fill="#fb7185"/>
    {txt(76, 184, "Passive Bill Tracking Trap", size=12, weight=700, fill="#f1f5f9")}
    {txt(76, 201, "Receipt-style apps only show where money went after bills pile up.", size=10.8, fill="#9eb0c9")}
    <circle cx="64" cy="226" r="3" fill="#fbbf24"/>
    {txt(76, 230, "Asset vs. Liability Blindness", size=12, weight=700, fill="#f1f5f9")}
    {txt(76, 247, "Hard to see how recurring outflows erode liquidity and solvency.", size=10.8, fill="#9eb0c9")}

    {glass_card(uid, 560, 120, 502, 148, rx=16, fill="glass", border="border")}
    {pill(580, 136, 182, 22, "TARGET CONSUMERS", dot_color="#38bdf8", text_color="#bae6fd", bg="#0a223b", border="#38bdf8", font_size=9.1, letter_spacing=1.0)}
    <circle cx="586" cy="178" r="3" fill="#38bdf8"/>
    {txt(598, 182, "Young Pros, Students &amp; First-Time Investors", size=11.6, weight=700, fill="#f1f5f9")}
    {txt(598, 198, "Moving from paycheck-to-paycheck into reserves &amp; equity compounding.", size=10.6, fill="#9eb0c9")}
    <circle cx="586" cy="221" r="3" fill="#34d399"/>
    {txt(598, 225, "Freelancers &amp; Global Earners (₹ $ € £ ¥)", size=11.6, weight=700, fill="#f1f5f9")}
    {txt(598, 241, "Multi-currency tracking in Finamo Command — zero sheet chaos.", size=10.6, fill="#9eb0c9")}
    <circle cx="586" cy="259" r="3" fill="#a78bfa"/>
    {txt(598, 262, "Privacy-Conscious Users · manual control, zero bank logins", size=10.6, weight=600, fill="#cbd5e1")}

    {txt(38, 294, "THE EBI SYSTEM · EXPENSE → BUDGET → INVEST", size=11.2, weight=700, fill="#edd9b0", ls=1.3)}
    <line x1="382" y1="290" x2="1062" y2="290" stroke="#c9ab73" stroke-opacity="0.26" stroke-width="1"/>

    <line x1="356" y1="362" x2="391" y2="362" stroke="#38bdf8" stroke-width="2" class="dash-flow"/>
    <polygon points="386,357 394,362 386,367" fill="#38bdf8"/>
    <line x1="709" y1="362" x2="744" y2="362" stroke="#34d399" stroke-width="2" class="dash-flow"/>
    <polygon points="739,357 747,362 739,367" fill="#34d399"/>

    {glass_card(uid, 38, 308, 318, 108, rx=15, fill="glass-accent", border="border")}
    <circle cx="68" cy="336" r="14" fill="#172f54" stroke="#60a5fa" stroke-width="1.3"/>
    {txt(68, 341, "E", size=13.5, weight=800, fill="#93c5fd", anchor="middle")}
    {txt(92, 341, "Expense", size=15, weight=700, fill="#f8fafc")}
    {txt(54, 370, "Log daily outflows &amp; recurring bills.", size=11.1, fill="#cbd5e1")}
    {txt(54, 388, "Spot lifestyle leaks early before they compound.", size=10.6, fill="#9eb0c9")}

    {glass_card(uid, 391, 308, 318, 108, rx=15, fill="glass", border="border-gold")}
    <circle cx="421" cy="336" r="14" fill="#2e2515" stroke="#e5cc9c" stroke-width="1.3"/>
    {txt(421, 341, "B", size=13.5, weight=800, fill="#edd9b0", anchor="middle")}
    {txt(445, 341, "Budget", size=15, weight=700, fill="#f8fafc")}
    {txt(407, 370, "Monthly category caps + custom alerts.", size=11.1, fill="#cbd5e1")}
    {txt(407, 388, "alert_threshold_pct · Needs / Wants / Reserve", size=9.8, fill="#edd9b0", mono=True)}

    {glass_card(uid, 744, 308, 318, 108, rx=15, fill="glass-emerald", border="border-emerald")}
    <circle cx="774" cy="336" r="14" fill="#08332c" stroke="#34d399" stroke-width="1.3"/>
    {txt(774, 341, "I", size=13.5, weight=800, fill="#6ee7b7", anchor="middle")}
    {txt(798, 341, "Invest", size=15, weight=700, fill="#f8fafc")}
    {txt(760, 370, "Redirect surplus into compounding assets.", size=11.1, fill="#cbd5e1")}
    {txt(760, 388, "Compounding · Protected · Liquid Reserve", size=10.6, fill="#6ee7b7")}

    {glass_card(uid, 38, 434, 676, 158, rx=16, fill="glass-deep", border="border")}
    {pill(58, 449, 256, 22, "RELIABILITY &amp; SAFETY GUARDRAILS", dot_color="#34d399", text_color="#a7f3d0", bg="#062922", border="#10b981", font_size=9.0, letter_spacing=0.9, pulse=True)}

    {txt(58, 492, "Deterministic Accounting", size=11.5, weight=700, fill="#93c5fd")}
    {txt(58, 510, "DashboardSummary · ExpenseStats", size=9.4, fill="#cbd5e1", mono=True)}
    {txt(58, 525, "BudgetsResponse · WealthOverview", size=9.4, fill="#cbd5e1", mono=True)}
    {txt(58, 544, "FastAPI / Pydantic + TS typed contracts", size=10.4, fill="#9eb0c9")}
    {txt(58, 560, "Low-dependency SVGs · pytest verified", size=10.4, fill="#9eb0c9")}
    {txt(58, 576, "Liability due-day solvency alerts", size=10.4, fill="#9eb0c9")}

    <line x1="366" y1="482" x2="366" y2="578" stroke="#334155" stroke-opacity="0.72" stroke-width="1"/>

    {txt(386, 492, "Data Safety, Privacy &amp; Security", size=11.5, weight=700, fill="#6ee7b7")}
    {txt(386, 510, "• Data minimization · zero bank-login scraping", size=10.5, fill="#cbd5e1")}
    {txt(386, 527, "• Stateless Bearer JWT + 401 auto-revocation", size=10.5, fill="#cbd5e1")}
    {txt(386, 544, "• safeNextUrl open-redirect validation", size=10.5, fill="#cbd5e1")}
    {txt(386, 561, "• expo-secure-store (Keychain / Keystore)", size=10.5, fill="#cbd5e1")}
    {txt(386, 578, "• Clause-by-clause consent · full CRUD ownership", size=10.5, fill="#cbd5e1")}

    {glass_card(uid, 734, 434, 328, 158, rx=16, fill="glass-emerald", border="border-emerald")}
    {txt(754, 458, "FINAMO COMMAND", size=9.5, weight=700, fill="#9eb0c9", mono=True, ls=1.0)}
    {pill(968, 444, 78, 20, "STRONG", dot_color="#34d399", text_color="#6ee7b7", bg="#062922", border="#10b981", font_size=8.3, letter_spacing=0.7, pulse=True)}
    <g transform="translate(806, 514)">
      <circle cx="0" cy="0" r="30" fill="none" stroke="#1e293b" stroke-width="8"/>
      <g class="spin-slow">
        <circle cx="0" cy="0" r="30" fill="none" stroke="#38bdf8" stroke-width="8" stroke-dasharray="68 122" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="30" fill="none" stroke="#34d399" stroke-width="8" stroke-dasharray="58 132" stroke-dashoffset="-74" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="30" fill="none" stroke="#818cf8" stroke-width="8" stroke-dasharray="40 150" stroke-dashoffset="-138" stroke-linecap="round"/>
      </g>
      {txt(0, 3.5, "E·B·I", size=9.5, weight=700, fill="#f8fafc", anchor="middle")}
    </g>
    {txt(806, 564, "Focus Mix", size=10.2, weight=700, fill="#f1f5f9", anchor="middle")}
    {txt(806, 578, "Reserve · Equity · Cash", size=8.6, fill="#9eb0c9", anchor="middle")}

    <g transform="translate(972, 526)">
      <path d="M -42 10 A 42 42 0 0 1 42 10" fill="none" stroke="#1e293b" stroke-width="8" stroke-linecap="round"/>
      <path d="M -42 10 A 42 42 0 0 1 31 -29" fill="none" stroke="url(#{uid}-line-emerald)" stroke-width="8" stroke-linecap="round" filter="url(#{uid}-softglow)"/>
      <circle cx="31" cy="-29" r="4.5" fill="#6ee7b7" class="pulse-dot"/>
      {txt(0, 4, "Positive", size=10, weight=700, fill="#6ee7b7", anchor="middle")}
    </g>
    {txt(972, 564, "Health Arc", size=10.2, weight=700, fill="#f1f5f9", anchor="middle")}
    {txt(972, 578, "Assets &gt; Liabilities", size=8.6, fill="#9eb0c9", anchor="middle")}

    {sweep_overlay(uid, h)}
  </g>
</svg>"""


def arch_row(
    uid: str,
    y: int,
    num: str,
    label: str,
    accent: str,
    border_id: str,
    fill_id: str,
    chips_line1: list[str],
    chips_line2: list[str],
    summary: str,
) -> str:
    out = glass_card(uid, 64, y, 972, 108, rx=14, fill=fill_id, border=border_id)
    out += f"""
    <rect x="82" y="{y+18}" width="176" height="72" rx="10" fill="#060c1a" fill-opacity="0.78" stroke="{accent}" stroke-opacity="0.48" stroke-width="1"/>
    {txt(98, y+42, f"ROW {num}", size=9.6, weight=700, fill=accent, mono=True, ls=1.2)}
    {txt(98, y+64, label, size=13.8, weight=800, fill="#f8fafc")}
    <circle cx="240" cy="{y+36}" r="3.4" fill="{accent}" class="pulse-dot"/>
    {txt(278, y+32, summary, size=11.0, weight=600, fill="#cbd5e1")}
"""
    cx = 278
    for text in chips_line1:
        plain = _html.unescape(text)
        cw = max(72, int(len(plain) * 6.35 + 22))
        if cx + cw > 1020:
            raise ValueError(f"Chip line 1 overflow on {label}: {text} ends at {cx+cw}")
        out += (
            f'    <rect x="{cx}" y="{y+44}" width="{cw}" height="24" rx="12" '
            f'fill="#0b152a" fill-opacity="0.90" stroke="{accent}" stroke-opacity="0.40" stroke-width="0.9"/>\n'
            f'    {txt(round(cx + cw/2, 1), y+59.5, text, size=9.8, weight=600, fill="#e2e8f0", anchor="middle", mono=True)}\n'
        )
        cx += cw + 8

    cx = 278
    for text in chips_line2:
        plain = _html.unescape(text)
        cw = max(68, int(len(plain) * 6.05 + 20))
        if cx + cw > 1020:
            raise ValueError(f"Chip line 2 overflow on {label}: {text} ends at {cx+cw}")
        out += (
            f'    <rect x="{cx}" y="{y+74}" width="{cw}" height="22" rx="11" '
            f'fill="#070e1c" fill-opacity="0.86" stroke="#64748b" stroke-opacity="0.40" stroke-width="0.9"/>\n'
            f'    {txt(round(cx + cw/2, 1), y+88.5, text, size=9.2, weight=500, fill="#cbd5e1", anchor="middle", mono=True)}\n'
        )
        cx += cw + 8
    return out


def build_monolith() -> str:
    uid, w, h = "ma", 1100, 636
    extra = f'<clipPath id="{uid}-clip"><rect x="1" y="1" width="{w-2}" height="{h-2}" rx="20"/></clipPath>'
    rows = "".join([
        arch_row(
            uid, 114, "01", "FRONTEND STACK", "#38bdf8", "border", "glass-accent",
            ["React Native 0.88", "Expo 58", "React 19", "TypeScript", "react-native-web"],
            ["Jinja2 SSR", "HTML5", "CSS3", "Vanilla JS", "react-native-svg", "Dark Glassmorphic UI"],
            "Universal Companion App (finamo-app) + Server-Rendered Web Views · Custom EBI Gauges &amp; Balance Beams",
        ),
        arch_row(
            uid, 244, "02", "BACKEND STACK", "#34d399", "border-emerald", "glass-emerald",
            ["Python", "FastAPI", "/api/v1 REST", "Pydantic Validation", "pytest"],
            ["auth · summary · expenses · budgets · wealth", "tsc --noEmit", "Pop!_OS Linux", "Git / GitHub"],
            "Unified Monolithic API &amp; SSR Engine · Deterministic Rollups &amp; Typed Client-Server Contracts",
        ),
        arch_row(
            uid, 374, "03", "SECURITY LAYER", "#a78bfa", "border-violet", "glass",
            ["Bearer JWT Auth", "401 Auto-Revoke", "safeNextUrl", "expo-secure-store"],
            ["Salted/Hashed Passwords", "Data Minimization", "Clause-by-Clause Consent", "Full CRUD"],
            "Zero Bank-Login Scraping · Hardware Keychain / Keystore Token Encryption · Open-Redirect Guards",
        ),
        arch_row(
            uid, 504, "04", "DATABASE LAYER", "#edd9b0", "border-gold", "glass-deep",
            ["Relational SQL", "SQLite (Local / Dev)", "PostgreSQL-Ready (Prod)"],
            ["alert_threshold_pct", "Liability due_day", "EBI &amp; Wealth Records", "₹ $ € £ ¥"],
            "Portable Single-File Dev Storage With Clean Cutover to Production Multi-User PostgreSQL",
        ),
    ])
    connectors = "".join(
        f"""
    <line x1="550" y1="{cy_top}" x2="550" y2="{cy_top+22}" stroke="{col}" stroke-width="2" class="dash-flow"/>
    <line x1="170" y1="{cy_top}" x2="170" y2="{cy_top+22}" stroke="{col}" stroke-width="1.6" stroke-opacity="0.7" class="dash-flow"/>
    <polygon points="545,{cy_top+17} 550,{cy_top+23} 555,{cy_top+17}" fill="{col}"/>
    <circle cx="940" cy="{cy_top+11}" r="3" fill="{col}" class="pulse-dot"/>"""
        for cy_top, col in [(222, "#38bdf8"), (352, "#34d399"), (482, "#a78bfa")]
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Finamo Monolithic Architecture Infrastructure — 4 Layered Stacks">
{shared_defs(uid, w, h, extra)}
  {canvas_bg(uid, w, h, 20)}
  <g clip-path="url(#{uid}-clip)">
    <ellipse cx="180" cy="180" rx="300" ry="200" fill="url(#{uid}-glow-blue)" class="glow-breath"/>
    <ellipse cx="920" cy="300" rx="300" ry="220" fill="url(#{uid}-glow-emerald)" class="glow-breath"/>
    <ellipse cx="300" cy="460" rx="280" ry="180" fill="url(#{uid}-glow-violet)" class="glow-breath"/>
    <ellipse cx="780" cy="540" rx="300" ry="150" fill="url(#{uid}-glow-gold)" opacity="0.7"/>

    <rect x="34" y="24" width="{w-68}" height="{h-48}" rx="20" fill="#091224" fill-opacity="0.50" stroke="url(#{uid}-border)" stroke-width="1.4"/>
    <rect x="34" y="24" width="{w-68}" height="{h-48}" rx="20" fill="none" stroke="#60a5fa" stroke-opacity="0.30" stroke-width="1.1" class="dash-flow-slow"/>

    {pill(58, 44, 348, 26, "MONOLITHIC ARCHITECTURE INFRASTRUCTURE", dot_color="#34d399", text_color="#a7f3d0", bg="#062922", border="#10b981", font_size=9.5, letter_spacing=1.0, pulse=True)}
    {txt(1036, 61, "Single Deployable Core · 4 Integrated Layers", size=10.2, fill="#9eb0c9", anchor="end", mono=True)}
    {txt(58, 94, "Stacked Glassmorphic System Topology", size=18.5, weight=800, fill="#f8fafc")}
    {txt(1036, 94, "SSR + /api/v1 + Mobile Companion → SQL", size=10.2, fill="#6ee7b7", anchor="end", mono=True)}

    {rows}
    {connectors}
    {sweep_overlay(uid, h)}
  </g>
</svg>"""


def build_agentic() -> str:
    uid, w, h = "ag", 1100, 350
    extra = f'<clipPath id="{uid}-clip"><rect x="1" y="1" width="{w-2}" height="{h-2}" rx="20"/></clipPath>'
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Agentic Coding Workflow — Visual Studio Code, Prompt History, and IMPLEMENTATION.md">
{shared_defs(uid, w, h, extra)}
  {canvas_bg(uid, w, h, 20)}
  <g clip-path="url(#{uid}-clip)">
    <ellipse cx="200" cy="180" rx="280" ry="200" fill="url(#{uid}-glow-blue)" class="glow-breath"/>
    <ellipse cx="890" cy="175" rx="270" ry="180" fill="url(#{uid}-glow-violet)" class="glow-breath"/>

    {orb(uid, 1044, 58, 16, "₹", "float-b", 0.52)}
    {orb(uid, 1078, 220, 12, "$", "float-a", 0.42)}

    {pill(38, 24, 246, 24, "AGENTIC CODING PLATFORM", dot_color="#38bdf8", text_color="#bae6fd", bg="#0a223b", border="#38bdf8", font_size=9.4, letter_spacing=1.1, pulse=True)}
    {txt(38, 76, "Visual Studio Code · Prompt-Driven Engineering", size=22, weight=800, fill="#f8fafc")}
    {txt(38, 96, "End-to-end iterative build anchored by structured prompts, living architecture specs, and automated checks.", size=11.9, fill="#9eb0c9")}

    {glass_card(uid, 38, 118, 326, 198, rx=15, fill="glass-accent", border="border")}
    <circle cx="58" cy="138" r="4" fill="#fb7185" fill-opacity="0.88"/>
    <circle cx="72" cy="138" r="4" fill="#fbbf24" fill-opacity="0.88"/>
    <circle cx="86" cy="138" r="4" fill="#34d399" fill-opacity="0.88"/>
    {txt(104, 142, "VISUAL STUDIO CODE", size=10.1, weight=700, fill="#93c5fd", mono=True)}
    <line x1="50" y1="154" x2="352" y2="154" stroke="#334155" stroke-opacity="0.72" stroke-width="0.9"/>
    {txt(58, 177, "finamo/", size=10.1, fill="#94a3b8", mono=True)}
    {txt(70, 196, "├── app.py · routers/api.py", size=10.0, fill="#6ee7b7", mono=True)}
    {txt(70, 214, "├── finamo-app/ (Expo 58)", size=10.0, fill="#bae6fd", mono=True)}
    {txt(70, 232, "├── IMPLEMENTATION.md", size=10.0, fill="#edd9b0", mono=True)}
    {txt(70, 250, "├── PROMPT_HISTORY.md", size=10.0, fill="#ddd6fe", mono=True)}
    {txt(70, 268, "└── tests/ (pytest + tsc)", size=10.0, fill="#cbd5e1", mono=True)}
    <rect x="58" y="282" width="132" height="20" rx="10" fill="#062922" stroke="#10b981" stroke-opacity="0.52" stroke-width="0.8"/>
    {txt(124, 295.5, "Pop!_OS · Git Sync", size=8.9, fill="#6ee7b7", anchor="middle", mono=True)}
    <rect x="204" y="285" width="7" height="14" fill="#38bdf8" class="cursor-blink"/>

    <line x1="364" y1="217" x2="386" y2="217" stroke="#38bdf8" stroke-width="2" class="dash-flow"/>
    <polygon points="382,212 390,217 382,222" fill="#38bdf8"/>

    {glass_card(uid, 389, 118, 326, 198, rx=15, fill="glass", border="border-violet")}
    {pill(409, 134, 182, 22, "PROMPT HISTORY USED", dot_color="#a78bfa", text_color="#ddd6fe", bg="#1b163b", border="#8b5cf6", font_size=9.1, letter_spacing=0.9)}
    {txt(409, 179, "Structured Iterative Prompts", size=11.5, weight=700, fill="#f1f5f9")}
    {txt(409, 200, "01 · Dark glass UI + grid tokens", size=9.6, fill="#cbd5e1", mono=True)}
    {txt(409, 218, "02 · EBI allocation &amp; Health Arc", size=9.6, fill="#cbd5e1", mono=True)}
    {txt(409, 236, "03 · /api/v1 FastAPI + SQL schema", size=9.6, fill="#cbd5e1", mono=True)}
    {txt(409, 254, "04 · JWT, 401 revoke &amp; safeNextUrl", size=9.6, fill="#cbd5e1", mono=True)}
    {txt(409, 272, "05 · Expo 58 + RN 0.88 companion", size=9.6, fill="#cbd5e1", mono=True)}
    {txt(409, 297, "Reproducible log · auditable decisions", size=9.8, fill="#a78bfa")}

    <line x1="715" y1="217" x2="737" y2="217" stroke="#e5cc9c" stroke-width="2" class="dash-flow"/>
    <polygon points="733,212 741,217 733,222" fill="#e5cc9c"/>

    {glass_card(uid, 740, 118, 322, 198, rx=15, fill="glass-deep", border="border-gold")}
    {pill(760, 134, 176, 22, "IMPLEMENTATION.md", dot_color="#edd9b0", text_color="#edd9b0", bg="#221c12", border="#c9ab73", font_size=9.1, letter_spacing=0.9)}
    {txt(760, 179, "Living Architecture Blueprint", size=11.5, weight=700, fill="#f1f5f9")}
    {txt(760, 200, "• Phase-by-phase build milestones", size=10.5, fill="#cbd5e1")}
    {txt(760, 218, "• API contract specs &amp; DB schema", size=10.5, fill="#cbd5e1")}
    {txt(760, 236, "• Security &amp; consent checklist", size=10.5, fill="#cbd5e1")}
    {txt(760, 254, "• Verification gates: pytest + tsc", size=10.5, fill="#cbd5e1")}
    {txt(760, 272, "• Deployment &amp; rollback runbook", size=10.5, fill="#cbd5e1")}
    <rect x="760" y="282" width="148" height="20" rx="10" fill="#1f1b14" stroke="#c9ab73" stroke-opacity="0.52" stroke-width="0.8"/>
    {txt(834, 295.5, "Single Source of Truth", size=8.9, fill="#edd9b0", anchor="middle", mono=True)}

    {sweep_overlay(uid, h)}
  </g>
</svg>"""


def build_roadmap() -> str:
    uid, w, h = "rm", 1100, 398
    extra = f'<clipPath id="{uid}-clip"><rect x="1" y="1" width="{w-2}" height="{h-2}" rx="20"/></clipPath>'
    cards = [
        (38, 118, "NEXT UP", "#34d399", "#062922", "#10b981", "border-emerald", "glass-emerald",
         "Live Multi-Currency FX Sync",
         "Automated exchange-rate conversion across",
         "₹, $, €, £, and ¥ with historical net-worth",
         "snapshots in base currency."),
        (391, 118, "NEXT UP", "#34d399", "#062922", "#10b981", "border-emerald", "glass-emerald",
         "Smart Bill &amp; Liability Alerts",
         "Recurring bill schedulers, automated",
         "due_day notifications, and downloadable",
         "CSV / PDF monthly cash-flow reports."),
        (744, 118, "PLANNED", "#38bdf8", "#0a223b", "#38bdf8", "border", "glass-accent",
         "Production Cloud Pipeline",
         "Docker Compose + PostgreSQL hosting,",
         "CI/CD gates (pytest + tsc), automated",
         "backups &amp; endpoint latency monitoring."),
        (38, 256, "PLANNED", "#38bdf8", "#0a223b", "#38bdf8", "border", "glass-accent",
         "Biometric Lock &amp; Backups",
         "Device biometrics on mobile, encrypted",
         "local JSON/CSV exports &amp; zero-credential",
         "manual bank statement CSV import."),
        (391, 256, "EXPLORING", "#a78bfa", "#1a1738", "#8b5cf6", "border-violet", "glass",
         "Opt-In AI Financial Copilot",
         "Privacy-safe spending forecasts, anomaly",
         "flags &amp; natural-language EBI Q&amp;A built",
         "without selling or leaking raw data."),
        (744, 256, "EXPLORING", "#edd9b0", "#221c12", "#c9ab73", "border-gold", "glass-deep",
         "Offline-First &amp; Widgets",
         "Local write queue with conflict-safe sync,",
         "home-screen EBI gauges &amp; interactive",
         "historical balance-beam trend replay."),
    ]
    cards_svg = ""
    for x, y, st, col, bg, bdr, b_id, f_id, title, l1, l2, l3 in cards:
        pw = 96 if len(st) <= 7 else 110
        cards_svg += glass_card(uid, x, y, 318, 120, rx=15, fill=f_id, border=b_id)
        cards_svg += pill(x + 18, y + 15, pw, 20, st, dot_color=col, text_color=col, bg=bg, border=bdr, font_size=8.4, letter_spacing=0.9, pulse=(st == "NEXT UP"))
        cards_svg += (
            f'\n    {txt(x+18, y+56, title, size=13.5, weight=700, fill="#f8fafc")}'
            f'\n    {txt(x+18, y+76, l1, size=10.6, fill="#cbd5e1")}'
            f'\n    {txt(x+18, y+92, l2, size=10.6, fill="#cbd5e1")}'
            f'\n    {txt(x+18, y+108, l3, size=10.6, fill="#9eb0c9")}'
        )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Finamo Roadmap and Future Updates">
{shared_defs(uid, w, h, extra)}
  {canvas_bg(uid, w, h, 20)}
  <g clip-path="url(#{uid}-clip)">
    <ellipse cx="160" cy="180" rx="280" ry="200" fill="url(#{uid}-glow-emerald)" class="glow-breath"/>
    <ellipse cx="940" cy="300" rx="300" ry="200" fill="url(#{uid}-glow-violet)" class="glow-breath"/>

    {orb(uid, 1036, 62, 17, "€", "float-c", 0.52)}
    {orb(uid, 976, 48, 13, "¥", "float-a", 0.42)}

    {pill(38, 24, 248, 24, "FUTURE UPDATES &amp; ROADMAP", dot_color="#edd9b0", text_color="#edd9b0", bg="#221c12", border="#c9ab73", font_size=9.3, letter_spacing=1.1)}
    {txt(38, 76, "Where Finamo Goes Next", size=22, weight=800, fill="#f8fafc")}
    {txt(38, 96, "Planned evolutions extending multi-currency automation, cloud reliability, and privacy-respecting intelligence.", size=11.9, fill="#9eb0c9")}

    {cards_svg}
    {sweep_overlay(uid, h)}
  </g>
</svg>"""


def build_footer() -> str:
    uid, w, h = "ft", 1100, 136
    extra = f'<clipPath id="{uid}-clip"><rect x="1" y="1" width="{w-2}" height="{h-2}" rx="20"/></clipPath>'
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Finamo Footer">
{shared_defs(uid, w, h, extra)}
  {canvas_bg(uid, w, h, 20)}
  <g clip-path="url(#{uid}-clip)">
    <ellipse cx="550" cy="128" rx="460" ry="110" fill="url(#{uid}-glow-emerald)" class="glow-breath"/>
    <ellipse cx="220" cy="30" rx="220" ry="90" fill="url(#{uid}-glow-blue)" opacity="0.7"/>
    {orb(uid, 92, 68, 18, "₹", "float-a", 0.58)}
    {orb(uid, 160, 102, 13, "£", "float-b", 0.44)}
    {orb(uid, 1008, 66, 18, "$", "float-c", 0.58)}
    {orb(uid, 940, 102, 13, "€", "float-a", 0.44)}

    {finamo_logo(416, 51, 0.90)}
    {txt(442, 57, "Finamo", size=22, weight=800, fill="#f8fafc")}
    {txt(530, 56, "· Let Money Work For You", size=14, weight=600, fill="#edd9b0")}
    {txt(550, 88, f"EXPENSE · BUDGET · INVEST  ·  Built by {esc(DEFAULT_AUTHOR)}", size=10.6, fill="#a8b8d0", anchor="middle", mono=True)}
    {txt(550, 109, "Privacy-First Personal Finance  ·  FastAPI  ·  Expo 58  ·  Visual Studio Code", size=10.3, fill="#6ee7b7", anchor="middle")}
    {sweep_overlay(uid, h)}
  </g>
</svg>"""


# ==============================================================================
# README.md TEMPLATE
# ==============================================================================
def build_readme(live_url: str, screenshot_rel: str) -> str:
    return f"""<div align="center">

<!-- ==================== ANIMATED GLASSMORPHIC HERO ==================== -->
<img src="./assets/finamo-hero.svg" alt="Finamo — Let Money Work For You" width="100%" />

<br />

# **Finamo**

**Let Money Work For You** — *Expense · Budget · Invest*

<p>
  <a href="{live_url}"><img src="https://img.shields.io/badge/Platform-Web%20SSR%20%7C%20iOS%20%7C%20Android-0f172a?style=for-the-badge&labelColor=091124&color=38bdf8" alt="Platform" /></a>
  <a href="#monolithic-architecture-infrastructure"><img src="https://img.shields.io/badge/Architecture-Monolithic%204--Layer-0f172a?style=for-the-badge&labelColor=091124&color=a78bfa" alt="Architecture" /></a>
  <a href="#about-finamo"><img src="https://img.shields.io/badge/Privacy-Zero%20Bank%20Scraping-0f172a?style=for-the-badge&labelColor=091124&color=34d399" alt="Privacy" /></a>
  <a href="#agentic-coding-workflow"><img src="https://img.shields.io/badge/Built%20With-Visual%20Studio%20Code-0f172a?style=for-the-badge&labelColor=091124&color=edd9b0" alt="VS Code" /></a>
</p>

<p>
  <a href="#live-ui-preview"><b>Live UI</b></a> ·
  <a href="#about-finamo"><b>About</b></a> ·
  <a href="#monolithic-architecture-infrastructure"><b>Architecture</b></a> ·
  <a href="#agentic-coding-workflow"><b>Agentic Dev</b></a> ·
  <a href="#future-updates--roadmap"><b>Roadmap</b></a> ·
  <a href="#quick-start"><b>Run Locally</b></a>
</p>

</div>

---

<a id="live-ui-preview"></a>

## **Live UI Preview**

> **Click the Finamo interface below to open the deployed app.** *(Pass `--live-url https://your-app-domain` to `generate_finamo_readme.py` to swap in your live URL.)*

<div align="center">
  <a href="{live_url}" target="_blank" rel="noopener noreferrer">
    <img src="./assets/finamo-ui-frame-top.svg" alt="Finamo Deployed UI Frame" width="100%" />
    <img src="{screenshot_rel}" alt="Finamo — Let Money Work For You Web UI (Finamo Command, Focus Mix, Health Arc)" width="100%" />
  </a>
</div>

<br />

---

<a id="about-finamo"></a>

## **About Finamo**

<div align="center">
  <img src="./assets/finamo-about.svg" alt="About Finamo — Problem, Target Users, EBI Loop, Reliability and Security Guardrails" width="100%" />
</div>

<br />

<details open>
<summary><b>1. Real-World Problem Finamo Solves — The EBI Solution</b></summary>

- **Passive Bill Tracking Trap:** Most expense apps act like digital receipts—showing users where money already went after bills pile up, without connecting daily spending to net worth.
- **Asset vs. Liability Blindness:** Everyday earners struggle to see how recurring outflows erode liquidity and increase liability risk over time.
- **The EBI Solution (Expense · Budget · Invest):** Finamo enforces an active three-step behavioral loop inspired by Warren Buffett's capital-discipline principles:
  1. **Expense (E):** Log and categorize daily outflows and recurring bills to spot cash-flow leaks early.
  2. **Budget (B):** Set monthly category limits with custom alert thresholds (`alert_threshold_pct`) across needs, wants, and liquid reserves to stay cash-flow positive.
  3. **Invest (I):** Redirect monthly surplus into compounding assets while tracking Asset vs. Liability balance (`Health Arc`: **Compounding · Protected · Liquid Reserve**).

</details>

<details>
<summary><b>2. Target Consumers</b></summary>

- **Young Professionals, Students & First-Time Wealth Builders:** Moving from paycheck-to-paycheck spending toward structured emergency reserves and equity investing.
- **Freelancers & Global / Multi-Currency Earners:** Managing income and expenses across currencies (`₹`, `$`, `€`, `£`, `¥`) inside a distraction-free command dashboard (**Finamo Command**) instead of complex spreadsheets.
- **Privacy-Conscious Individuals:** Wanting manual, intentional financial control without linking live bank credentials to third-party data aggregators or ad-driven fintech apps.

</details>

<details>
<summary><b>3. Financial & Economic Reliability</b></summary>

- **Deterministic Accounting & Typed Contracts:** Strict server-side validation (**FastAPI / Pydantic**) paired with strongly typed TypeScript API contracts (`DashboardSummary`, `ExpenseStats`, `BudgetsResponse`, `WealthOverview`) ensures consistent monthly aggregations, category rollups, and net-worth calculations across web and mobile.
- **Proactive Risk Guardrails:** Built-in budget threshold alerts (`alert_threshold_pct`), due-day tracking on liabilities, and **Focus Mix** indicators translate raw numbers into actionable solvency signals before overspending turns into debt.
- **Low-Dependency, Auditable Architecture:** Zero heavy UI/chart bloat—custom SVG visualizations and straightforward REST endpoints keep latency low, calculations transparent, and regression testing via `pytest` deterministic.

</details>

<details>
<summary><b>4. Data Safety, Privacy & Security Guardrails</b></summary>

- **Data Minimization:** Collects only profile name, email, salted/hashed password credentials, and user-entered EBI/wealth records—no bank-login scraping and zero sales of financial data to advertisers or brokers.
- **Authentication & Session Boundaries:** Stateless Bearer token (`JWT`) authentication guards every `/api/v1` financial route, with automatic client-side session revocation on `401 Unauthorized` and safe redirect validation (`safeNextUrl`) to block open-redirect attacks.
- **Device-Level Credential Protection:** Mobile tokens are encrypted at rest in hardware-backed keystores via `expo-secure-store` (iOS Keychain / Android Keystore).
- **Full User Ownership & Explicit Consent:** Interactive, clause-by-clause Privacy Policy and Terms verification ensures informed onboarding, and users retain full CRUD control to edit or permanently delete any expense, budget, or wealth entry at any time.

</details>

<br />

---

<a id="monolithic-architecture-infrastructure"></a>

## **Monolithic Architecture Infrastructure**

All four Finamo layers operate inside one cohesive **Monolithic Architecture Infrastructure**—combining server-rendered web views, typed `/api/v1` JSON endpoints for the universal mobile/web companion, strict security guardrails, and portable relational SQL storage in a single auditable codebase.

<div align="center">
  <img src="./assets/finamo-monolith-arch.svg" alt="Finamo Monolithic Architecture Infrastructure — Frontend, Backend, Security, and Database Layers" width="100%" />
</div>

<br />

| Layer | Infrastructure Row | Core Technologies & Controls |
| :---: | :--- | :--- |
| **Row 1** | **Frontend Stack** | **Web SSR:** `Jinja2`, `HTML5`, `CSS3`, Vanilla JavaScript · **Companion (`finamo-app`):** `React Native 0.88`, `Expo 58`, `React 19`, `TypeScript`, `react-native-web`, `react-native-svg` (custom EBI gauges, balance beams, dark glassmorphic UI) |
| **Row 2** | **Backend Stack** | `Python`, **FastAPI** (`/api/v1` REST endpoints for `auth`, `summary`, `expenses`, `budgets`, `wealth`), `Pydantic` validation, typed API contracts (`DashboardSummary`, `ExpenseStats`, `BudgetsResponse`, `WealthOverview`), `pytest`, `tsc --noEmit`, Linux (`Pop!_OS`), Git/GitHub |
| **Row 3** | **Security Layer** | Stateless Bearer `JWT` auth on all `/api/v1` financial routes · Auto session revocation on `401 Unauthorized` · `safeNextUrl` open-redirect protection · `expo-secure-store` (iOS Keychain / Android Keystore) · Salted/hashed passwords · Data minimization · Interactive clause-by-clause consent · Full user CRUD deletion |
| **Row 4** | **Database Layer** | Relational SQL storage · **`SQLite`** for zero-config local/dev portability · **`PostgreSQL`-ready** for production multi-user workloads · Composite monthly budgets (`alert_threshold_pct`), liability `due_day` tracking, multi-currency records (`₹`, `$`, `€`, `£`, `¥`) |

<br />

---

<a id="agentic-coding-workflow"></a>

## **Agentic Coding Platform, Prompt History & `IMPLEMENTATION.md`**

<div align="center">
  <img src="./assets/finamo-agentic-dev.svg" alt="Agentic Coding Workflow — Visual Studio Code, Prompt History Used, and IMPLEMENTATION.md" width="100%" />
</div>

<br />

- **Agentic Coding Platform:** **Visual Studio Code** (on Pop!_OS Linux) used as the primary iterative development hub for planning, agentic code generation, diff reviews, and running terminal checks (`pytest`, `tsc --noEmit`, Git checkpoints).
- **Prompt History Used:** [`./PROMPT_HISTORY.md`](./PROMPT_HISTORY.md) — structured record of the iterative prompts driving Finamo's architecture, UI aesthetics, security hardening, and companion client.
- **Architecture Blueprint:** [`./IMPLEMENTATION.md`](./IMPLEMENTATION.md) — living technical spec capturing module boundaries, API contracts, verification gates, and deployment notes.

<details>
<summary><b>View Prompt History Phases (Summary)</b></summary>

| Phase | Prompt Focus | Output / Artifact |
| :---: | :--- | :--- |
| `01` | Dark obsidian grid canvas, frosted glassmorphic tokens & floating currency orbs | Landing page CSS & `finamo-app` SVG theme |
| `02` | EBI allocation logic (`Expense · Budget · Invest`), `Focus Mix` & `Health Arc` | Domain services, gauges & balance-beam visuals |
| `03` | Unified FastAPI `/api/v1` REST API + Jinja2 SSR + SQL schema | Typed `DashboardSummary`, `ExpenseStats`, `BudgetsResponse`, `WealthOverview` |
| `04` | Security & privacy guardrails | Bearer JWT, `401` auto-revocation, `safeNextUrl`, `expo-secure-store`, consent flow |
| `05` | Cross-platform companion & QA hardening | `Expo 58` / `React Native 0.88` / `React 19` + `pytest` & `tsc --noEmit` |

</details>

<br />

---

<a id="future-updates--roadmap"></a>

## **Future Updates & Roadmap**

<div align="center">
  <img src="./assets/finamo-roadmap.svg" alt="Finamo Future Updates and Roadmap" width="100%" />
</div>

<br />

| Horizon | Milestone | Scope |
| :---: | :--- | :--- |
| **Next Up** | **Live Multi-Currency FX Sync** | Real-time rates & historical snapshots across `₹`, `$`, `€`, `£`, and `¥` in base currency |
| **Next Up** | **Smart Bill & Liability Alerts** | Recurring bill schedulers, automated `due_day` alerts, and downloadable CSV / PDF reports |
| **Planned** | **Production Cloud Pipeline** | Docker Compose + PostgreSQL hosting, CI/CD (`pytest` + `tsc`) gates, backups & latency metrics |
| **Planned** | **Biometric Lock & Encrypted Backup** | Device biometrics on mobile, encrypted local exports, and zero-credential CSV statement import |
| **Exploring** | **Opt-In AI Financial Copilot** | Privacy-safe spending forecasts, anomaly detection & natural-language EBI Q&A |
| **Exploring** | **Offline-First & Widgets** | Local write queue with sync, home-screen EBI gauges & interactive historical balance-beam replay |

<br />

---

<a id="quick-start"></a>

## **Quick Start**

```bash
# 1. Clone the repository
git clone https://github.com/AiDisUpTorr/Finamo.git
cd Finamo

# 2. Run the FastAPI backend & SSR web app
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload

# 3. Run backend tests
pytest

# 4. Run the cross-platform companion (finamo-app) in a second terminal
cd finamo-app
npm install
npm run typecheck    # tsc --noEmit
npm run web          # Expo Web (or: npm start for Expo Go QR)
```

---

<div align="center">
  <img src="./assets/finamo-footer.svg" alt="Finamo — Let Money Work For You Footer" width="100%" />
</div>
"""


# ==============================================================================
# OPTIONAL INTERACTIVE HTML GLASSMORPHIC PREVIEW (real backdrop-filter + JS)
# ==============================================================================
def build_html_preview(live_url: str, screenshot_rel: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Finamo — Animated Glassmorphic README Preview</title>
<style>
  :root {{
    --bg: #050914;
    --glass: rgba(16, 26, 48, 0.46);
    --border: rgba(156, 192, 255, 0.24);
    --emerald: #34d399;
    --blue: #38bdf8;
    --gold: #edd9b0;
    --violet: #a78bfa;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    font-family: {FONT_SANS};
    color: #e2e8f0;
    background:
      radial-gradient(ellipse 650px 420px at 15% 18%, rgba(37,99,235,0.22), transparent 70%),
      radial-gradient(ellipse 700px 480px at 85% 40%, rgba(16,185,129,0.20), transparent 70%),
      radial-gradient(ellipse 600px 380px at 50% 90%, rgba(99,102,241,0.18), transparent 70%),
      linear-gradient(rgba(34,52,86,0.34) 1px, transparent 1px),
      linear-gradient(90deg, rgba(34,52,86,0.34) 1px, transparent 1px),
      var(--bg);
    background-size: auto, auto, auto, 38px 38px, 38px 38px, auto;
    min-height: 100vh;
    overflow-x: hidden;
  }}
  .orbs span {{
    position: fixed;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), rgba(100,136,196,0.06));
    border: 1px solid rgba(147,197,253,0.20);
    backdrop-filter: blur(8px);
    color: rgba(220,230,245,0.52);
    font-weight: 700;
    pointer-events: none;
    animation: drift 10s ease-in-out infinite;
    z-index: 0;
  }}
  @keyframes drift {{
    0%, 100% {{ transform: translateY(0) translateX(0); }}
    50% {{ transform: translateY(-22px) translateX(8px); }}
  }}
  main {{
    position: relative;
    z-index: 1;
    max-width: 1120px;
    margin: 0 auto;
    padding: 36px 20px 64px;
    display: flex;
    flex-direction: column;
    gap: 26px;
  }}
  .glass-panel {{
    background: var(--glass);
    backdrop-filter: blur(18px) saturate(140%);
    -webkit-backdrop-filter: blur(18px) saturate(140%);
    border: 1px solid var(--border);
    border-radius: 22px;
    padding: 20px;
    box-shadow: 0 22px 50px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255,255,255,0.16);
    transition: transform 0.25s ease, border-color 0.25s ease;
    opacity: 0;
    transform: translateY(20px);
  }}
  .glass-panel.visible {{ opacity: 1; transform: translateY(0); transition: opacity 0.6s ease, transform 0.6s ease, border-color 0.25s ease; }}
  .glass-panel:hover {{ border-color: rgba(110, 231, 183, 0.48); }}
  .glass-panel img {{ width: 100%; display: block; border-radius: 14px; }}
  .ui-link img:first-child {{ border-radius: 14px 14px 0 0; }}
  .ui-link img:last-child {{ border-radius: 0 0 14px 14px; }}
  h2 {{ margin: 0 0 14px; font-size: 1.05rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); }}
  .note {{ font-size: 0.88rem; color: #9eb0c9; text-align: center; margin: 0; }}
  @media (prefers-reduced-motion: reduce) {{
    .orbs span {{ animation: none; }}
    .glass-panel {{ opacity: 1; transform: none; }}
  }}
</style>
</head>
<body>
  <div class="orbs" aria-hidden="true">
    <span style="width:52px;height:52px;top:12%;left:4%;font-size:22px;animation-delay:0s;">₹</span>
    <span style="width:44px;height:44px;top:36%;right:4%;font-size:19px;animation-delay:1.8s;">$</span>
    <span style="width:38px;height:38px;top:68%;left:3%;font-size:16px;animation-delay:3.2s;">€</span>
    <span style="width:46px;height:46px;top:82%;right:5%;font-size:19px;animation-delay:2.1s;">£</span>
    <span style="width:36px;height:36px;top:22%;right:10%;font-size:15px;animation-delay:4.2s;">¥</span>
  </div>
  <main>
    <section class="glass-panel tilt"><img src="./assets/finamo-hero.svg" alt="Finamo Hero" /></section>
    <section class="glass-panel tilt">
      <h2>Live UI Preview · Click to Launch</h2>
      <a class="ui-link" href="{live_url}" target="_blank" rel="noopener noreferrer">
        <img src="./assets/finamo-ui-frame-top.svg" alt="Browser Bar" />
        <img src="{screenshot_rel}" alt="Finamo UI Screenshot" />
      </a>
    </section>
    <section class="glass-panel tilt"><img src="./assets/finamo-about.svg" alt="About Finamo" /></section>
    <section class="glass-panel tilt"><img src="./assets/finamo-monolith-arch.svg" alt="Monolithic Architecture Infrastructure" /></section>
    <section class="glass-panel tilt"><img src="./assets/finamo-agentic-dev.svg" alt="Agentic Coding Platform" /></section>
    <section class="glass-panel tilt"><img src="./assets/finamo-roadmap.svg" alt="Future Updates and Roadmap" /></section>
    <section class="glass-panel tilt"><img src="./assets/finamo-footer.svg" alt="Finamo Footer" /></section>
    <p class="note">Local glassmorphic browser preview (real CSS <code>backdrop-filter</code> + tilt). On GitHub, commit <code>README.md</code> and <code>assets/</code>.</p>
  </main>
<script>
  const observer = new IntersectionObserver((entries) => {{
    entries.forEach((entry) => {{
      if (entry.isIntersecting) entry.target.classList.add('visible');
    }});
  }}, {{ threshold: 0.08 }});
  document.querySelectorAll('.glass-panel').forEach((el) => observer.observe(el));

  document.querySelectorAll('.tilt').forEach((card) => {{
    card.addEventListener('mousemove', (e) => {{
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(1200px) rotateX(${{-y * 2.2}}deg) rotateY(${{x * 2.2}}deg)`;
    }});
    card.addEventListener('mouseleave', () => {{
      card.style.transform = '';
    }});
  }});
</script>
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Finamo's animated glassmorphic README and SVGs.")
    parser.add_argument("--out", default=".", help="Target repository directory (default: current directory)")
    parser.add_argument("--live-url", default=DEFAULT_REPO_URL, help="Deployed Finamo app URL for the clickable UI preview")
    parser.add_argument("--screenshot", default=None, help="Optional path to your UI screenshot to copy into assets/")
    parser.add_argument("--preview", action="store_true", help="Also generate readme_preview.html with real CSS backdrop-filter & JS tilt")
    args = parser.parse_args()

    out_dir = Path(args.out).resolve()
    assets_dir = out_dir / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)

    screenshot_rel = f"./assets/{DEFAULT_SCREENSHOT_NAME}"
    if args.screenshot:
        src = Path(args.screenshot).expanduser().resolve()
        if not src.is_file():
            raise FileNotFoundError(f"Screenshot not found: {src}")
        dest_name = f"finamo-ui-preview{src.suffix.lower() or '.jpg'}"
        shutil.copy2(src, assets_dir / dest_name)
        screenshot_rel = f"./assets/{dest_name}"
        print(f"Copied screenshot -> {assets_dir / dest_name}")

    svgs = {
        "finamo-hero.svg": build_hero(),
        "finamo-ui-frame-top.svg": build_ui_frame_top(args.live_url),
        "finamo-about.svg": build_about(),
        "finamo-monolith-arch.svg": build_monolith(),
        "finamo-agentic-dev.svg": build_agentic(),
        "finamo-roadmap.svg": build_roadmap(),
        "finamo-footer.svg": build_footer(),
    }

    for name, svg_xml in svgs.items():
        path = assets_dir / name
        path.write_text(svg_xml.strip() + "\n", encoding="utf-8")
        ET.parse(path)  # strict XML check
        print(f"Generated & validated: {path.relative_to(out_dir)} ({path.stat().st_size:,} bytes)")

    readme_path = out_dir / "README.md"
    readme_path.write_text(build_readme(args.live_url, screenshot_rel), encoding="utf-8")
    print(f"Generated: {readme_path.relative_to(out_dir)} ({readme_path.stat().st_size:,} bytes)")

    if args.preview:
        preview_path = out_dir / "readme_preview.html"
        preview_path.write_text(build_html_preview(args.live_url, screenshot_rel), encoding="utf-8")
        print(f"Generated: {preview_path.relative_to(out_dir)} ({preview_path.stat().st_size:,} bytes)")

    print("\nDone. Add your UI screenshot at", screenshot_rel, "if you did not pass --screenshot.")


if __name__ == "__main__":
    main()
