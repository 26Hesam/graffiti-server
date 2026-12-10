const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // فایل‌های html اینجا میرن

// --- API ها (ارتباط بازی با دیتابیس) ---

// 1. ثبت نام و ورود
app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  try {
    const info = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, password);
    res.json({ ok: true, userId: info.lastInsertRowid, username });
  } catch (e) {
    res.status(400).json({ error: 'این اسم قبلا گرفته شده' });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password);
  if (!user) return res.status(401).json({ error: 'نام یا رمز اشتباهه' });
  res.json({ ok: true, userId: user.id, username: user.username });
});

// 2. ثبت گرافیتی روی دیوار
app.post('/api/graffiti', (req, res) => {
  const { userId, pixels } = req.body;
  const info = db.prepare('INSERT INTO graffitis (user_id, pixels) VALUES (?, ?)').run(userId, JSON.stringify(pixels));
  res.json({ ok: true, id: info.lastInsertRowid });
});

// 3. گرفتن همه گرافیتی‌ها برای دیوار عمومی
app.get('/api/graffiti', (req, res) => {
  const graffitis = db.prepare(`
    SELECT g.id, g.pixels, u.username 
    FROM graffitis g JOIN users u ON u.id = g.user_id 
    ORDER BY g.id DESC LIMIT 100
  `).all();
  
  // تبدیل رشته JSON به آرایه
  graffitis.forEach(g => g.pixels = JSON.parse(g.pixels));
  res.json(graffitis);
});

// 4. لیدربورد (تعداد گرافیتی هر کاربر)
app.get('/api/leaderboard', (req, res) => {
  const board = db.prepare(`
    SELECT u.username, COUNT(g.id) as count
    FROM users u LEFT JOIN graffitis g ON g.user_id = u.id
    GROUP BY u.id ORDER BY count DESC LIMIT 10
  `).all();
  res.json(board);
});

// --- اجرای سرور ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});