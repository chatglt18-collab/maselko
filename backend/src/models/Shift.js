const { db } = require('../config/database');

class Shift {
  static findAll() {
    const stmt = db.prepare(`
      SELECT s.*, u.name as user_name, u.role as user_role
      FROM shifts s
      LEFT JOIN users u ON s.user_id = u.id
      ORDER BY s.created_at DESC
    `);
    return stmt.all();
  }

  static findById(id) {
    const stmt = db.prepare(`
      SELECT s.*, u.name as user_name, u.role as user_role
      FROM shifts s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `);
    return stmt.get(id);
  }

  static findByUserId(userId) {
    const stmt = db.prepare(`
      SELECT * FROM shifts
      WHERE user_id = ?
      ORDER BY created_at DESC
    `);
    return stmt.all(userId);
  }

  static findActiveByUserId(userId) {
    const stmt = db.prepare(`
      SELECT * FROM shifts
      WHERE user_id = ? AND status = 'active'
      ORDER BY created_at DESC
      LIMIT 1
    `);
    return stmt.get(userId);
  }

  static create({ userId, startTime }) {
    const stmt = db.prepare(`
      INSERT INTO shifts (user_id, start_time, status)
      VALUES (?, ?, 'active')
    `);
    const result = stmt.run(userId, startTime);
    return this.findById(result.lastInsertRowid);
  }

  static endShift(id, endTime) {
    const stmt = db.prepare(`
      UPDATE shifts
      SET end_time = ?, status = 'completed', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(endTime, id);
    return this.findById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM shifts WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = Shift;
