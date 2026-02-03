require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const express = require("express");

/* ===== BOT SETUP ===== */

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

const CHANNEL = process.env.CHANNEL;
const API_URL = process.env.API_URL;
const IMAGE = process.env.BANNER;

/* ===== UPTIME SERVER ===== */

const app = express();
app.get("/", (req, res) => res.send("MR RABBIT BOT RUNNING 🐰"));
app.listen(3000);

/* ===== MENU TEXT ===== */

const LOCK_TEXT = `
╔══『 🛰️ OSINT INFO RADAR 』══╗
┃ 🤖 Developer : MR RABBIT 🐰
╠═══════════════════════
┃ 🔒 ACCESS LOCKED
┃ 👉 Join Channel First
╚═══════════════════════╝
`;

const START_TEXT = `
╔══『 🛰️ OSINT INFO RADAR 』══╗
┃ 🤖 Developer : MR RABBIT 🐰
╠═══════════════════════
┃ ⚡ Number Intelligence Bot
┃ 📊 Fast Lookup System
╚═══════════════════════╝
`;

/* ===== CHANNEL CHECK ===== */

async function checkChannel(userId) {
  try {
    const member = await bot.getChatMember(CHANNEL, userId);
    return ["member", "administrator", "creator"].includes(member.status);
  } catch {
    return false;
  }
}

/* ===== START COMMAND ===== */

bot.onText(/\/start/, async (msg) => {

  const chatId = msg.chat.id;

  await bot.sendPhoto(chatId, IMAGE, {
    caption: START_TEXT,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "📢 Join Channel",
            url: `https://t.me/${CHANNEL.replace("@","")}`
          }
        ]
      ]
    }
  });
});

/* ===== /NUM COMMAND ===== */

bot.onText(/\/num (.+)/, async (msg, match) => {

  /* Only Group Allowed */
  if (msg.chat.type === "private") {
    return bot.sendMessage(
      msg.chat.id,
      "❌ This Command Works Only In Group"
    );
  }

  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const number = match[1];

  /* ===== CHANNEL CHECK ===== */

  const channelOk = await checkChannel(userId);

  if (!channelOk) {
    return bot.sendMessage(chatId, LOCK_TEXT, {
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "📢 Join Channel",
              url: `https://t.me/${CHANNEL.replace("@","")}`
            }
          ]
        ]
      }
    });
  }

  /* ===== API LOOKUP ===== */

  try {

    const res = await axios.get(`${API_URL}&number=${number}`);

    const data = JSON.stringify(res.data, null, 2);

    /* TXT CREATE */

    const fileName = `lookup_${number}.txt`;
    const filePath = path.join(__dirname, fileName);

    fs.writeFileSync(filePath, data);

    const sent = await bot.sendDocument(chatId, filePath, {
      caption: `📄 Lookup Result For ${number}

⚠️ Auto Delete After 3 Minutes
🔍 Powered By MR RABBIT`
    });

    /* AUTO DELETE */

    setTimeout(() => {
      bot.deleteMessage(chatId, sent.message_id).catch(()=>{});
      fs.unlinkSync(filePath);
    }, 180000);

  } catch (err) {
    bot.sendMessage(chatId, "❌ Lookup Failed");
  }

});
