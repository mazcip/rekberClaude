const { Telegraf } = require('telegraf');
const db = require('../config/database');

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

// Generate random 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP to user via Telegram
const sendOTP = async (telegramChatId, purpose = 'verification') => {
  try {
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Update OTP in database
    await db.execute(
      'UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE telegram_chat_id = ?',
      [otp, expiresAt, telegramChatId]
    );

    // Send OTP via Telegram
    const message = `🔐 *Kode OTP Anda*\n\n` +
                   `Kode: \`${otp}\`\n` +
                   `Tujuan: ${purpose}\n` +
                   `Berlaku hingga: ${expiresAt.toLocaleTimeString('id-ID')}\n\n` +
                   `⚠️ Jangan berikan kode ini kepada siapapun!`;

    await bot.telegram.sendMessage(telegramChatId, message, { parse_mode: 'Markdown' });

    return { success: true, message: 'OTP sent successfully' };
  } catch (error) {
    console.error('Error sending OTP:', error);
    return { success: false, message: 'Failed to send OTP' };
  }
};

// Verify OTP
const verifyOTP = async (userId, inputOTP) => {
  try {
    const [rows] = await db.execute(
      'SELECT otp_code, otp_expires_at FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return { valid: false, message: 'User not found' };
    }

    const { otp_code, otp_expires_at } = rows[0];

    if (!otp_code || !otp_expires_at) {
      return { valid: false, message: 'No OTP found. Please request a new one.' };
    }

    if (new Date() > new Date(otp_expires_at)) {
      return { valid: false, message: 'OTP has expired. Please request a new one.' };
    }

    if (otp_code !== inputOTP) {
      return { valid: false, message: 'Invalid OTP code.' };
    }

    // Clear OTP after successful verification
    await db.execute(
      'UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = ?',
      [userId]
    );

    return { valid: true, message: 'OTP verified successfully' };
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return { valid: false, message: 'Verification failed' };
  }
};

// Send notification message
const sendNotification = async (telegramChatId, message) => {
  try {
    await bot.telegram.sendMessage(telegramChatId, message, { parse_mode: 'Markdown' });
    return { success: true };
  } catch (error) {
    console.error('Error sending notification:', error);
    return { success: false };
  }
};

// Bot command handlers
bot.command('start', (ctx) => {
  const chatId = ctx.chat.id;
  ctx.reply(
    `👋 Selamat datang di *Rekber Bot*!\n\n` +
    `Chat ID Anda: \`${chatId}\`\n\n` +
    `Gunakan Chat ID ini untuk menghubungkan akun Anda di aplikasi Rekber.`,
    { parse_mode: 'Markdown' }
  );
});

bot.command('help', (ctx) => {
  ctx.reply(
    `📖 *Bantuan Rekber Bot*\n\n` +
    `/start - Dapatkan Chat ID Anda\n` +
    `/help - Tampilkan bantuan\n\n` +
    `Bot ini akan mengirimkan notifikasi dan OTP untuk keperluan keamanan akun Anda.`,
    { parse_mode: 'Markdown' }
  );
});

// Launch bot
const startBot = () => {
  bot.launch()
    .then(() => console.log('✅ Telegram Bot started successfully!'))
    .catch(err => console.error('❌ Telegram Bot Error:', err));

  // Enable graceful stop
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
};

module.exports = {
  bot,
  sendOTP,
  verifyOTP,
  sendNotification,
  startBot
};
