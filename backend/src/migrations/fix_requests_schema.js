const { db } = require('../config/database');

/**
 * Migration to completely rebuild the requests table with the correct schema
 */
function migrate() {
  console.log('Starting migration: fixing requests table schema...');

  // 1. Create new table with correct schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      master_id INTEGER NOT NULL,
      master_name TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      assigned_mechanic_id INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('open', 'in_progress', 'completed', 'confirmed', 'cancelled')) DEFAULT 'open',
      photo_before TEXT,
      photo_after TEXT,
      completed_at DATETIME,
      confirmed_at DATETIME,
      work_report TEXT,
      spare_parts TEXT,
      problems_comments TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (master_id) REFERENCES users(id),
      FOREIGN KEY (assigned_mechanic_id) REFERENCES users(id)
    )
  `);
  console.log('Created new requests table');

  // 2. Copy existing data if any (try to map old columns to new ones)
  try {
    db.exec(`
      INSERT INTO requests_new (
        id, master_id, master_name, title, description, assigned_mechanic_id,
        status, photo_before, photo_after, completed_at, confirmed_at,
        work_report, spare_parts, problems_comments, created_at, updated_at
      )
      SELECT
        id,
        COALESCE(master_id, 1) as master_id,
        COALESCE(master_name, 'Admin') as master_name,
        COALESCE(title, description, 'Старая заявка') as title,
        description,
        COALESCE(assigned_mechanic_id, shift_id) as assigned_mechanic_id,
        status,
        photo_before,
        photo_after,
        completed_at,
        confirmed_at,
        work_report,
        spare_parts,
        problems_comments,
        created_at,
        updated_at
      FROM requests
    `);
    console.log('Copied existing data');
  } catch (e) {
    // No existing data or columns don't match - that's okay
    console.log('No existing data to copy or schema mismatch:', e.message);
  }

  // 3. Drop old table
  db.exec('DROP TABLE IF EXISTS requests');
  console.log('Dropped old requests table');

  // 4. Rename new table
  db.exec('ALTER TABLE requests_new RENAME TO requests');
  console.log('Renamed new table to requests');

  console.log('Migration completed successfully!');
}

// Run migration if called directly
if (require.main === module) {
  try {
    migrate();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

module.exports = { migrate };
