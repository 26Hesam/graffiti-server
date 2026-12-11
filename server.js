const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 1. ثبت نام و ورود
app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  try {
    const info = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, password);
    res.json({ ok: true, userId: info.lastInsertRowid, username });
  } catch (e) {
    res.status(400).json({ error: 'این اسم قبلا گرفته شده. یه اسم دیگه بذار.' });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password);
  if (!user) return res.status(401).json({ error: 'نام یا رمز اشتباهه' });
  res.json({ ok: true, userId: user.id, username: user.username, gangId: user.gang_id });
});

// 2. گرفتن وضعیت کاربر (طرحش رو داره یا نه؟ عضو گنگه یا نه؟)
app.get('/api/user/:id', (req, res) => {
  const user = db.prepare('SELECT id, username, gang_id FROM users WHERE id = ?').get(req.params.id);
  const draft = db.prepare('SELECT pixels FROM user_drafts WHERE user_id = ?').get(req.params.id);
  const gang = user.gang_id ? db.prepare('SELECT * FROM gangs WHERE id = ?').get(user.gang_id) : null;
  res.json({ user, draft: draft ? JSON.parse(draft.pixels) : null, gang });
});

// 3. ذخیره طرح تنهایی
app.post('/api/draft', (req, res) => {
  const { userId, pixels } = req.body;
  db.prepare('INSERT OR REPLACE INTO user_drafts (user_id, pixels) VALUES (?, ?)').run(userId, JSON.stringify(pixels));
  res.json({ ok: true });
});

// 4. ساخت گنگ
app.post('/api/gang/create', (req, res) => {
  const { userId, name, isPublic, pixels } = req.body;
  try {
    const info = db.prepare('INSERT INTO gangs (name, leader_id, is_public, pixels) VALUES (?, ?, ?, ?)').run(name, userId, isPublic ? 1 : 0, JSON.stringify(pixels));
    db.prepare('UPDATE users SET gang_id = ? WHERE id = ?').run(info.lastInsertRowid, userId);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: 'این اسم گنگ قبلا گرفته شده.' });
  }
});

// 5. درخواست عضویت در گنگ
app.post('/api/gang/join', (req, res) => {
  const { userId, gangName } = req.body;
  const gang = db.prepare('SELECT * FROM gangs WHERE name = ?').get(gangName);
  if (!gang) return res.status(404).json({ error: 'گنگ پیدا نشد' });
  
  if (gang.is_public) {
    db.prepare('UPDATE users SET gang_id = ? WHERE id = ?').run(gang.id, userId);
    res.json({ ok: true, type: 'joined' });
  } else {
    db.prepare('INSERT INTO gang_requests (gang_id, user_id) VALUES (?, ?)').run(gang.id, userId);
    res.json({ ok: true, type: 'requested' });
  }
});

// 6. گرفتن درخواست‌های گنگ (برای مدیر)
app.get('/api/gang/:id/requests', (req, res) => {
  const reqs = db.prepare(`
    SELECT r.id, u.username FROM gang_requests r 
    JOIN users u ON u.id = r.user_id 
    WHERE r.gang_id = ? AND r.status = 'pending'
  `).all(req.params.id);
  res.json(reqs);
});

// 7. تایید یا رد درخواست
app.post('/api/gang/request/handle', (req, res) => {
  const { requestId, action, gangId, userId } = req.body;
  if (action === 'accept') {
    db.prepare('UPDATE users SET gang_id = ? WHERE id = ?').run(gangId, userId);
    db.prepare("UPDATE gang_requests SET status = 'accepted' WHERE id = ?").run(requestId);
  } else {
    db.prepare("UPDATE gang_requests SET status = 'rejected' WHERE id = ?").run(requestId);
  }
  res.json({ ok: true });
});

// 8. گرافیتی زدن
app.post('/api/graffiti', (req, res) => {
  const { userId, pixels } = req.body;
  db.prepare('INSERT INTO graffitis (user_id, pixels) VALUES (?, ?)').run(userId, JSON.stringify(pixels));
  res.json({ ok: true });
});

// 9. لیدربورد
app.get('/api/leaderboard', (req, res) => {
  const users = db.prepare(`SELECT u.username, COUNT(g.id) as count FROM users u LEFT JOIN graffitis g ON g.user_id = u.id GROUP BY u.id ORDER BY count DESC LIMIT 10`).all();
  const gangs = db.prepare(`SELECT g.name, COUNT(gr.id) as count FROM gangs g LEFT JOIN users u ON u.gang_id = g.id LEFT JOIN graffitis gr ON gr.user_id = u.id GROUP BY g.id ORDER BY count DESC LIMIT 10`).all();
  res.json({ users, gangs });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
