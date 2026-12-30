import asyncio
import json
import logging
import mimetypes
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import asyncpg
from aiohttp import web
from aiogram import Bot, Dispatcher
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    BotCommand,
    BotCommandScopeChat,
    BotCommandScopeDefault,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    MenuButtonWebApp,
    Message,
    WebAppInfo,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
log = logging.getLogger("tessera")

TOKEN = os.getenv("BOT_TOKEN") or os.getenv("TOKEN")
WEBAPP_URL = (os.getenv("WEBAPP_URL") or "").strip()
DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip()
ADMIN_ID = (os.getenv("ADMIN_ID") or "").strip()
PORT = int(os.getenv("PORT") or "3000")

BASE_DIR = Path(__file__).resolve().parent
DOCS_DIR = (BASE_DIR / "docs").resolve()
DATA_DIR = Path(os.getenv("DATA_DIR") or str(BASE_DIR / "data")).resolve()
FALLBACK_JSONL = DATA_DIR / "run_logs.jsonl"

dp = Dispatcher()
db_pool: Optional[asyncpg.Pool] = None

CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS run_logs (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    client_run_id TEXT UNIQUE,
    app_version TEXT,
    tg_user_id BIGINT,
    tg_username TEXT,
    tg_first_name TEXT,
    outcome TEXT NOT NULL,
    class_id TEXT NOT NULL,
    seals_count INT NOT NULL DEFAULT 0,
    seals JSONB NOT NULL DEFAULT '[]'::jsonb,
    reached_act INT NOT NULL DEFAULT 1,
    reached_room INT NOT NULL DEFAULT 1,
    killed_by TEXT,
    total_kills INT NOT NULL DEFAULT 0,
    total_turns INT NOT NULL DEFAULT 0,
    total_dmg_taken INT NOT NULL DEFAULT 0,
    attacks_blocked INT NOT NULL DEFAULT 0,
    shields_used INT NOT NULL DEFAULT 0,
    gold_earned INT NOT NULL DEFAULT 0,
    gold_spent INT NOT NULL DEFAULT 0,
    gold_end INT NOT NULL DEFAULT 0,
    stone_earned INT NOT NULL DEFAULT 0,
    shards_earned INT NOT NULL DEFAULT 0,
    duration_sec INT NOT NULL DEFAULT 0,
    buildings_start JSONB NOT NULL DEFAULT '{}'::jsonb,
    altar_start JSONB NOT NULL DEFAULT '{}'::jsonb,
    final_dice JSONB NOT NULL DEFAULT '[]'::jsonb,
    final_relics JSONB NOT NULL DEFAULT '[]'::jsonb,
    final_specials JSONB NOT NULL DEFAULT '[]'::jsonb,
    act_stats JSONB NOT NULL DEFAULT '{}'::jsonb,
    raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_run_logs_created_at ON run_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_run_logs_tg_user ON run_logs (tg_user_id);
"""


def normalize_dsn(dsn: str) -> str:
    if dsn.startswith("postgres://"):
        return "postgresql://" + dsn[len("postgres://"):]
    return dsn


async def init_db() -> None:
    global db_pool
    if not DATABASE_URL:
        log.warning("DATABASE_URL is not set; run logs will be saved to %s", FALLBACK_JSONL)
        return
    try:
        db_pool = await asyncpg.create_pool(
            dsn=normalize_dsn(DATABASE_URL),
            min_size=1,
            max_size=5,
            command_timeout=15,
        )
        async with db_pool.acquire() as conn:
            await conn.execute(CREATE_TABLE_SQL)
        log.info("PostgreSQL connected and table run_logs is ready.")
    except Exception as exc:
        log.exception("Failed to initialize PostgreSQL pool: %s", exc)
        db_pool = None


def safe_int(val: Any, default: int = 0) -> int:
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


def safe_str(val: Any, max_len: int = 128) -> Optional[str]:
    if val is None:
        return None
    s = str(val).strip()
    return s[:max_len] if s else None


def append_fallback_jsonl(payload: dict) -> None:
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        record = {"saved_at": datetime.now(timezone.utc).isoformat(), **payload}
        with FALLBACK_JSONL.open("a", encoding="utf-8") as f:
            f.write(json.dumps(record, ensure_ascii=False) + "\n")
    except Exception as exc:
        log.warning("Fallback JSONL write failed: %s", exc)


async def persist_run_log(payload: dict) -> str:
    tg_user = payload.get("tgUser") if isinstance(payload.get("tgUser"), dict) else {}
    stats = payload.get("stats") if isinstance(payload.get("stats"), dict) else {}
    seals = payload.get("seals") if isinstance(payload.get("seals"), list) else []

    client_run_id = safe_str(payload.get("runUid"), 96)
    app_version = safe_str(payload.get("appVersion"), 32) or "unknown"
    tg_user_id = safe_int(tg_user.get("id"), 0) or None
    tg_username = safe_str(tg_user.get("username"), 64)
    tg_first_name = safe_str(tg_user.get("first_name"), 64)
    outcome = safe_str(payload.get("outcome"), 24) or "death"
    class_id = safe_str(payload.get("classId"), 32) or "wanderer"
    reached_act = safe_int(payload.get("act"), 1)
    reached_room = safe_int(payload.get("room"), 1)
    killed_by = safe_str(payload.get("killedBy"), 96)
    total_kills = safe_int(payload.get("kills"), 0)
    total_turns = safe_int(stats.get("totalTurns"), 0)
    total_dmg_taken = safe_int(stats.get("totalDmgTaken"), 0)
    attacks_blocked = safe_int(stats.get("attacksBlocked"), 0)
    shields_used = safe_int(stats.get("shieldsUsed"), 0)
    gold_earned = safe_int(stats.get("goldEarned"), 0)
    gold_spent = safe_int(stats.get("goldSpent"), 0)
    gold_end = safe_int(payload.get("goldEnd"), 0)
    stone_earned = safe_int(payload.get("stoneEarned"), 0)
    shards_earned = safe_int(payload.get("shardsEarned"), 0)
    duration_sec = safe_int(payload.get("durationSec"), 0)

    buildings_json = json.dumps(payload.get("buildingsStart") or {}, ensure_ascii=False)
    altar_json = json.dumps(payload.get("altarStart") or {}, ensure_ascii=False)
    seals_json = json.dumps(seals, ensure_ascii=False)
    dice_json = json.dumps(payload.get("finalDice") or [], ensure_ascii=False)
    relics_json = json.dumps(payload.get("finalRelics") or [], ensure_ascii=False)
    specials_json = json.dumps(payload.get("finalSpecials") or [], ensure_ascii=False)
    act_stats_json = json.dumps(stats.get("byAct") or {}, ensure_ascii=False)
    raw_json = json.dumps(payload, ensure_ascii=False)

    if db_pool is not None:
        try:
            async with db_pool.acquire() as conn:
                await conn.execute(
                    """
                    INSERT INTO run_logs (
                        client_run_id, app_version, tg_user_id, tg_username, tg_first_name,
                        outcome, class_id, seals_count, seals,
                        reached_act, reached_room, killed_by,
                        total_kills, total_turns, total_dmg_taken, attacks_blocked, shields_used,
                        gold_earned, gold_spent, gold_end, stone_earned, shards_earned, duration_sec,
                        buildings_start, altar_start, final_dice, final_relics, final_specials,
                        act_stats, raw_payload
                    ) VALUES (
                        $1, $2, $3, $4, $5,
                        $6, $7, $8, $9::jsonb,
                        $10, $11, $12,
                        $13, $14, $15, $16, $17,
                        $18, $19, $20, $21, $22, $23,
                        $24::jsonb, $25::jsonb, $26::jsonb, $27::jsonb, $28::jsonb,
                        $29::jsonb, $30::jsonb
                    )
                    ON CONFLICT (client_run_id) DO NOTHING
                    """,
                    client_run_id, app_version, tg_user_id, tg_username, tg_first_name,
                    outcome, class_id, len(seals), seals_json,
                    reached_act, reached_room, killed_by,
                    total_kills, total_turns, total_dmg_taken, attacks_blocked, shields_used,
                    gold_earned, gold_spent, gold_end, stone_earned, shards_earned, duration_sec,
                    buildings_json, altar_json, dice_json, relics_json, specials_json,
                    act_stats_json, raw_json,
                )
            return "postgres"
        except Exception as exc:
            log.exception("PostgreSQL insert failed, falling back to JSONL: %s", exc)

    append_fallback_jsonl(payload)
    return "jsonl"


CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
}


async def handle_options(_request: web.Request) -> web.Response:
    return web.Response(status=204, headers=CORS_HEADERS)


async def handle_health(_request: web.Request) -> web.Response:
    return web.json_response(
        {"ok": True, "db": db_pool is not None, "version": "v6.17"},
        headers=CORS_HEADERS,
    )


async def handle_run_log(request: web.Request) -> web.Response:
    try:
        raw = await request.read()
        if len(raw) > 65536:
            return web.json_response({"ok": False, "error": "payload too large"}, status=413, headers=CORS_HEADERS)
        payload = json.loads(raw.decode("utf-8"))
        if not isinstance(payload, dict):
            return web.json_response({"ok": False, "error": "invalid json"}, status=400, headers=CORS_HEADERS)
    except Exception:
        return web.json_response({"ok": False, "error": "bad request"}, status=400, headers=CORS_HEADERS)

    backend = await persist_run_log(payload)
    log.info(
        "Run log saved (%s): user=%s class=%s outcome=%s act=%s/%s seals=%s",
        backend,
        (payload.get("tgUser") or {}).get("username") or (payload.get("tgUser") or {}).get("id"),
        payload.get("classId"),
        payload.get("outcome"),
        payload.get("act"),
        payload.get("room"),
        len(payload.get("seals") or []),
    )
    return web.json_response({"ok": True, "backend": backend}, headers=CORS_HEADERS)


async def handle_static(request: web.Request) -> web.StreamResponse:
    rel = request.match_info.get("path", "").lstrip("/")
    if not rel:
        rel = "index.html"
    target = (DOCS_DIR / rel).resolve()
    try:
        target.relative_to(DOCS_DIR)
    except ValueError:
        raise web.HTTPForbidden()
    if not target.is_file():
        raise web.HTTPNotFound()

    headers = {"Cache-Control": "no-cache"} if target.name == "index.html" else {}
    return web.FileResponse(path=target, headers=headers)


async def start_http_server() -> web.AppRunner:
    app = web.Application(client_max_size=131072)
    app.router.add_route("OPTIONS", "/api/run-log", handle_options)
    app.router.add_route("OPTIONS", "/api/health", handle_options)
    app.router.add_get("/api/health", handle_health)
    app.router.add_post("/api/run-log", handle_run_log)
    if DOCS_DIR.is_dir():
        app.router.add_get("/", handle_static)
        app.router.add_get("/{path:.*}", handle_static)
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "0.0.0.0", PORT)
    await site.start()
    log.info("HTTP/API server listening on 0.0.0.0:%d", PORT)
    return runner


def build_launch_kb() -> Optional[InlineKeyboardMarkup]:
    if not WEBAPP_URL:
        return None
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="🎲 Открыть Tessera",
                    web_app=WebAppInfo(url=WEBAPP_URL),
                )
            ]
        ]
    )


@dp.message(CommandStart())
async def cmd_start(message: Message) -> None:
    kb = build_launch_kb()
    if kb is None:
        await message.answer("Ошибка конфигурации: не задана ссылка WEBAPP_URL.")
        return
    await message.answer(
        "Костёр в Заставе уже горит, Мастер раскладывает ширму. Заходи в Tessera:",
        reply_markup=kb,
    )


@dp.message(Command("help"))
async def cmd_help(message: Message) -> None:
    text = (
        "🎲 <b>Tessera</b> — тактический рогалик с физическими 3D-костями.\n\n"
        "• Бросай кости на арену и закрывай боковые слоты ХП и красные атаки врага.\n"
        "• Круг Силы даёт Фокус на навыки (+1, −1, Переворот, Пробой и др.).\n"
        "• Камень 🪨 и Осколки ✦ сохраняются навсегда — отстраивай 5 зданий Заставы и Алтарь Граней."
    )
    await message.answer(text, parse_mode="HTML", reply_markup=build_launch_kb())


@dp.message(Command("stats"))
async def cmd_stats(message: Message) -> None:
    if ADMIN_ID and str(message.from_user.id) != ADMIN_ID:
        return
    if db_pool is None:
        await message.answer("PostgreSQL не подключён (проверь переменную DATABASE_URL).")
        return
    try:
        async with db_pool.acquire() as conn:
            total = await conn.fetchval("SELECT COUNT(*) FROM run_logs")
            wins = await conn.fetchval("SELECT COUNT(*) FROM run_logs WHERE outcome = 'victory'")
            rows = await conn.fetch(
                """
                SELECT tg_username, tg_first_name, class_id, outcome, seals_count,
                       reached_act, reached_room, total_turns, gold_spent, killed_by
                FROM run_logs
                ORDER BY created_at DESC
                LIMIT 8
                """
            )
        lines = [f"📊 Всего забегов в БД: {total} (побед: {wins})"]
        for r in rows:
            who = r["tg_username"] or r["tg_first_name"] or "anon"
            res = "🏆" if r["outcome"] == "victory" else f"💀 Акт {r['reached_act']}.{r['reached_room']}"
            killer = f" ({r['killed_by']})" if r["killed_by"] and r["outcome"] != "victory" else ""
            lines.append(
                f"• {who} | {r['class_id']} | 🔥{r['seals_count']} | {res}{killer} | ходов: {r['total_turns']}, трат: {r['gold_spent']}🪙"
            )
        await message.answer("\n".join(lines))
    except Exception as exc:
        log.exception("Failed /stats query: %s", exc)
        await message.answer("Ошибка чтения статистики из БД.")


async def setup_bot_ui(bot: Bot) -> None:
    default_cmds = [
        BotCommand(command="start", description="Открыть Tessera"),
        BotCommand(command="help", description="Как играть в Tessera"),
    ]
    if not ADMIN_ID:
        default_cmds.append(BotCommand(command="stats", description="Статистика забегов из БД"))

    try:
        await bot.set_my_commands(default_cmds, scope=BotCommandScopeDefault())
        log.info("Default slash commands registered (%d).", len(default_cmds))
    except Exception as exc:
        log.warning("Failed to set default bot commands: %s", exc)

    if ADMIN_ID.isdigit():
        admin_cmds = [
            BotCommand(command="start", description="Открыть Tessera"),
            BotCommand(command="stats", description="Статистика забегов из БД"),
            BotCommand(command="help", description="Как играть в Tessera"),
        ]
        try:
            await bot.set_my_commands(
                admin_cmds,
                scope=BotCommandScopeChat(chat_id=int(ADMIN_ID)),
            )
            log.info("Admin slash commands registered for chat %s.", ADMIN_ID)
        except Exception as exc:
            log.warning("Failed to set admin bot commands: %s", exc)

    if WEBAPP_URL:
        try:
            await bot.set_chat_menu_button(
                menu_button=MenuButtonWebApp(
                    text="🎲 Играть",
                    web_app=WebAppInfo(url=WEBAPP_URL),
                )
            )
            log.info("Chat MenuButtonWebApp configured -> %s", WEBAPP_URL)
        except Exception as exc:
            log.warning("Failed to set chat menu button: %s", exc)


async def main() -> None:
    if not TOKEN:
        raise ValueError("Не задан токен бота (BOT_TOKEN или TOKEN).")
    await init_db()
    runner = await start_http_server()
    bot = Bot(token=TOKEN)
    await setup_bot_ui(bot)
    try:
        await dp.start_polling(bot)
    finally:
        await runner.cleanup()
        if db_pool is not None:
            await db_pool.close()


if __name__ == "__main__":
    asyncio.run(main())
