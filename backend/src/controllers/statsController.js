const { db } = require('../config/database');

// Получить полную статистику по всем работникам
const getWorkersStats = async (req, res) => {
  try {
    // Получаем всех работников
    const workers = db.prepare(`
      SELECT id, name, phone, specialization, created_at
      FROM users
      WHERE role = 'worker'
    `).all();

    // Для каждого работника получаем статистику
    const workersWithStats = workers.map(worker => {
      // Текущая активная смена
      const activeShift = db.prepare(`
        SELECT id, start_time, status
        FROM shifts
        WHERE user_id = ? AND status = 'active'
        ORDER BY start_time DESC
        LIMIT 1
      `).get(worker.id);

      // Последняя завершенная смена
      const lastShift = db.prepare(`
        SELECT id, start_time, end_time, status
        FROM shifts
        WHERE user_id = ? AND status = 'completed'
        ORDER BY end_time DESC
        LIMIT 1
      `).get(worker.id);

      // Текущие задачи (в работе)
      const currentTasks = db.prepare(`
        SELECT id, title, description, status, created_at
        FROM requests
        WHERE assigned_mechanic_id = ? AND status IN ('open', 'in_progress')
        ORDER BY created_at DESC
      `).all(worker.id);

      // Выполненные задачи за последние 30 дней
      const completedTasks = db.prepare(`
        SELECT id, title, description, status, created_at, completed_at,
               work_report, spare_parts, problems_comments, photo_before, photo_after
        FROM requests
        WHERE assigned_mechanic_id = ?
        AND status IN ('completed', 'confirmed')
        AND completed_at >= datetime('now', '-30 days')
        ORDER BY completed_at DESC
      `).all(worker.id);

      // Общая статистика задач
      const taskStats = db.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
          SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open
        FROM requests
        WHERE assigned_mechanic_id = ?
      `).get(worker.id);

      // Количество смен за месяц
      const shiftsCount = db.prepare(`
        SELECT COUNT(*) as count
        FROM shifts
        WHERE user_id = ?
        AND start_time >= datetime('now', '-30 days')
      `).get(worker.id);

      return {
        ...worker,
        isOnShift: !!activeShift,
        activeShift: activeShift ? {
          id: activeShift.id,
          startTime: activeShift.start_time,
        } : null,
        lastShift: lastShift ? {
          id: lastShift.id,
          startTime: lastShift.start_time,
          endTime: lastShift.end_time,
        } : null,
        currentTasks: currentTasks.map(t => ({
          id: t.id,
          title: t.title,
          description: t.description,
          status: t.status,
          createdAt: t.created_at,
        })),
        completedTasks: completedTasks.map(t => ({
          id: t.id,
          title: t.title,
          description: t.description,
          status: t.status,
          createdAt: t.created_at,
          completedAt: t.completed_at,
          workReport: t.work_report,
          spareParts: t.spare_parts,
          problemsComments: t.problems_comments,
          photoBefore: t.photo_before,
          photoAfter: t.photo_after,
        })),
        stats: {
          totalTasks: taskStats.total || 0,
          confirmedTasks: taskStats.confirmed || 0,
          completedTasks: taskStats.completed || 0,
          inProgressTasks: taskStats.in_progress || 0,
          openTasks: taskStats.open || 0,
          shiftsThisMonth: shiftsCount.count || 0,
        }
      };
    });

    res.json(workersWithStats);
  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

// Получить сводную статистику
const getSummaryStats = async (req, res) => {
  try {
    // Общая статистика по задачам
    const taskStats = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open
      FROM requests
    `).get();

    // Работники на смене
    const workersOnShift = db.prepare(`
      SELECT COUNT(DISTINCT user_id) as count
      FROM shifts
      WHERE status = 'active'
    `).get();

    // Всего работников
    const totalWorkers = db.prepare(`
      SELECT COUNT(*) as count
      FROM users
      WHERE role = 'worker'
    `).get();

    // Задачи за сегодня
    const todayTasks = db.prepare(`
      SELECT
        COUNT(*) as created,
        SUM(CASE WHEN status IN ('completed', 'confirmed') THEN 1 ELSE 0 END) as completed
      FROM requests
      WHERE date(created_at) = date('now')
    `).get();

    res.json({
      tasks: {
        total: taskStats.total || 0,
        confirmed: taskStats.confirmed || 0,
        completed: taskStats.completed || 0,
        inProgress: taskStats.in_progress || 0,
        open: taskStats.open || 0,
      },
      workers: {
        total: totalWorkers.count || 0,
        onShift: workersOnShift.count || 0,
      },
      today: {
        tasksCreated: todayTasks.created || 0,
        tasksCompleted: todayTasks.completed || 0,
      }
    });
  } catch (error) {
    console.error('Ошибка получения сводной статистики:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

// Экспорт отчета в текстовый формат
const exportReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let dateFilter = '';
    if (startDate && endDate) {
      dateFilter = `AND completed_at BETWEEN '${startDate}' AND '${endDate}'`;
    } else {
      dateFilter = `AND completed_at >= datetime('now', '-30 days')`;
    }

    // Получаем выполненные задачи
    const tasks = db.prepare(`
      SELECT
        r.id, r.title, r.description, r.status,
        r.created_at, r.completed_at,
        r.work_report, r.spare_parts, r.problems_comments,
        u.name as worker_name, u.specialization
      FROM requests r
      LEFT JOIN users u ON r.assigned_mechanic_id = u.id
      WHERE r.status IN ('completed', 'confirmed') ${dateFilter}
      ORDER BY r.completed_at DESC
    `).all();

    // Формируем текстовый отчет
    let report = '='.repeat(60) + '\n';
    report += 'ОТЧЕТ О ВЫПОЛНЕННЫХ РАБОТАХ\n';
    report += '='.repeat(60) + '\n\n';
    report += `Дата формирования: ${new Date().toLocaleString('ru-RU')}\n`;
    report += `Период: ${startDate || 'последние 30 дней'} - ${endDate || 'сегодня'}\n`;
    report += `Всего выполнено задач: ${tasks.length}\n\n`;
    report += '-'.repeat(60) + '\n\n';

    tasks.forEach((task, index) => {
      report += `${index + 1}. ${task.title}\n`;
      report += `   Исполнитель: ${task.worker_name || 'Не указан'} (${task.specialization || '-'})\n`;
      report += `   Статус: ${task.status === 'confirmed' ? 'Принята' : 'Выполнена'}\n`;
      report += `   Создана: ${new Date(task.created_at).toLocaleString('ru-RU')}\n`;
      report += `   Завершена: ${new Date(task.completed_at).toLocaleString('ru-RU')}\n`;
      if (task.description) {
        report += `   Описание: ${task.description}\n`;
      }
      if (task.work_report) {
        report += `   Отчет о работе: ${task.work_report}\n`;
      }
      if (task.spare_parts) {
        report += `   Запчасти: ${task.spare_parts}\n`;
      }
      if (task.problems_comments) {
        report += `   Комментарии: ${task.problems_comments}\n`;
      }
      report += '\n' + '-'.repeat(60) + '\n\n';
    });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=report.txt');
    res.send(report);
  } catch (error) {
    console.error('Ошибка экспорта отчета:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

module.exports = {
  getWorkersStats,
  getSummaryStats,
  exportReport
};
