// Vercel Serverless Function: принимает бронь и шлёт её в Telegram.
// Переменные окружения: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (можно несколько через запятую)
const esc = (v, n) => String(v == null ? '' : v).slice(0, n).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  let b = req.body;
  try { if (typeof b === 'string') b = JSON.parse(b || '{}'); } catch (e) { return res.status(400).json({ ok: false }); }
  b = b || {};
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: бот заполнил скрытое поле
  if (!b.date || !b.time || !b.contact || String(b.contact).length < 5) return res.status(400).json({ ok: false, error: 'invalid' });

  const token = process.env.TELEGRAM_BOT_TOKEN, chats = (process.env.TELEGRAM_CHAT_ID || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!token || !chats.length) return res.status(500).json({ ok: false, error: 'not_configured' });

  const text = ['🔔 <b>Новая бронь</b>',
    `📅 ${esc(b.date, 10)} в ${esc(b.time, 5)}`,
    `👥 Гостей: ${esc(b.guests, 3)}`,
    `✨ ${esc(b.mood, 40)}`,
    `👤 ${esc(b.name, 60) || '—'}`,
    `📞 ${esc(b.contact, 80)}`].join('\n');

  try {
    const results = await Promise.all(chats.map(chat_id =>
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id, text, parse_mode: 'HTML' })
      })));
    if (!results.some(r => r.ok)) return res.status(502).json({ ok: false });
    return res.status(200).json({ ok: true });
  } catch (e) { return res.status(502).json({ ok: false }); }
};
