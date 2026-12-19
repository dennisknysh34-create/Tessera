import asyncio
import os
from aiogram import Bot, Dispatcher
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, Message, WebAppInfo

TOKEN = os.getenv("BOT_TOKEN") or os.getenv("TOKEN")
WEBAPP_URL = os.getenv("WEBAPP_URL")

dp = Dispatcher()


@dp.message(CommandStart())
async def cmd_start(message: Message):
    if not WEBAPP_URL:
        await message.answer("Ошибка конфигурации: не задана ссылка WEBAPP_URL.")
        return

    kb = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="🎲 Открыть Tessera",
                    web_app=WebAppInfo(url=WEBAPP_URL),
                )
            ]
        ]
    )
    await message.answer("Костёр в Заставе уже горит, Мастер раскладывает ширму. Заходи в Tessera:", reply_markup=kb)


async def main():
    if not TOKEN:
        raise ValueError("Не задан токен бота (BOT_TOKEN или TOKEN).")
    bot = Bot(token=TOKEN)
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
