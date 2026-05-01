const { db } = require('../config/database');
const bcrypt = require('bcrypt');

class User {
  static findAll() {
    const stmt = db.prepare('SELECT id, phone, name, role, specialization, avatar, created_at FROM users');
    return stmt.all();
  }

  static findById(id) {
    const stmt = db.prepare('SELECT id, phone, name, role, specialization, avatar, created_at FROM users WHERE id = ?');
    return stmt.get(id);
  }

  static findByPhone(phone) {
    const stmt = db.prepare('SELECT * FROM users WHERE phone = ?');
    return stmt.get(phone);
  }

  static async create({ phone, password, name, role, specialization = null, avatar = null }) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const stmt = db.prepare(`
      INSERT INTO users (phone, password, name, role, specialization, avatar)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(phone, hashedPassword, name, role, specialization, avatar);
    return this.findById(result.lastInsertRowid);
  }

  static async update(id, { phone, name, role, specialization, avatar }) {
    const updates = [];
    const values = [];

    if (phone !== undefined) {
      updates.push('phone = ?');
      values.push(phone);
    }
    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (role !== undefined) {
      updates.push('role = ?');
      values.push(role);
    }
    if (specialization !== undefined) {
      updates.push('specialization = ?');
      values.push(specialization);
    }
    if (avatar !== undefined) {
      updates.push('avatar = ?');
      values.push(avatar);
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = db.prepare(`
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = ?
    `);
    stmt.run(...values);
    return this.findById(id);
  }

  static async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const stmt = db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(hashedPassword, id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM users WHERE id = ?');
    return stmt.run(id);
  }

  static async verifyPassword(user, password) {
    return bcrypt.compare(password, user.password);
  }

  static updateFCMToken(userId, fcmToken) {
    const stmt = db.prepare('UPDATE users SET fcm_token = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(fcmToken, userId);
    return this.findById(userId);
  }

  static getUsersByRole(role) {
    const stmt = db.prepare('SELECT id, phone, name, role, specialization, avatar, fcm_token FROM users WHERE role = ?');
    return stmt.all(role);
  }

  static getWorkers() {
    const stmt = db.prepare('SELECT id, phone, name, role, specialization, avatar, fcm_token FROM users WHERE role = ?');
    return stmt.all('worker');
  }

  static getFCMTokenByUserId(userId) {
    const stmt = db.prepare('SELECT fcm_token FROM users WHERE id = ?');
    const result = stmt.get(userId);
    return result?.fcm_token;
  }
}

module.exports = User;
