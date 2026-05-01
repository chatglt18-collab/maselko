const { db } = require('../config/database');

class Request {
  static findAll() {
    const stmt = db.prepare(`
      SELECT * FROM requests
      ORDER BY created_at DESC
    `);
    return stmt.all();
  }

  static findById(id) {
    const stmt = db.prepare(`
      SELECT * FROM requests
      WHERE id = ?
    `);
    return stmt.get(id);
  }

  static findByUserId(userId) {
    const stmt = db.prepare(`
      SELECT * FROM requests
      WHERE assigned_mechanic_id = ?
      ORDER BY created_at DESC
    `);
    return stmt.all(userId);
  }

  static findByMasterId(masterId) {
    const stmt = db.prepare(`
      SELECT * FROM requests
      WHERE master_id = ?
      ORDER BY created_at DESC
    `);
    return stmt.all(masterId);
  }

  static create(data) {
    const {
      masterId,
      masterName,
      title,
      description,
      assignedMechanicId,
      status = 'open'
    } = data;

    const stmt = db.prepare(`
      INSERT INTO requests (
        master_id, master_name, title, description, assigned_mechanic_id, status
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      masterId, masterName, title, description || '', assignedMechanicId, status
    );

    return this.findById(result.lastInsertRowid);
  }

  static update(id, data) {
    const updates = [];
    const values = [];

    const fields = {
      masterId: 'master_id',
      masterName: 'master_name',
      title: 'title',
      description: 'description',
      assignedMechanicId: 'assigned_mechanic_id',
      status: 'status',
      photoBefore: 'photo_before',
      photoAfter: 'photo_after',
      completedAt: 'completed_at',
      confirmedAt: 'confirmed_at',
      workReport: 'work_report',
      spareParts: 'spare_parts',
      problemsComments: 'problems_comments'
    };

    Object.entries(fields).forEach(([key, dbField]) => {
      if (data[key] !== undefined) {
        updates.push(`${dbField} = ?`);
        values.push(data[key]);
      }
    });

    if (updates.length === 0) return this.findById(id);

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = db.prepare(`
      UPDATE requests
      SET ${updates.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.findById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM requests WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = Request;
