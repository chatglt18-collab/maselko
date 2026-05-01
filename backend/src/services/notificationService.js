const admin = require('firebase-admin');
const User = require('../models/User');

class NotificationService {
  constructor() {
    this.initialized = false;
  }

  initialize() {
    try {
      // Firebase не обязателен - приложение работает и без него
      try {
        const serviceAccount = require('../../serviceAccount.json');
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
        this.initialized = true;
        console.log('✓ Firebase Admin SDK инициализирован');
      } catch (error) {
        console.log('⚠ Firebase не настроен. Уведомления отключены.');
        this.initialized = false;
      }
    } catch (error) {
      console.error('Ошибка инициализации Firebase:', error);
      this.initialized = false;
    }
  }

  async sendNotification(userId, notification) {
    if (!this.initialized) {
      return;
    }

    try {
      const user = User.findById(userId);
      if (!user || !user.fcm_token) {
        return;
      }

      const message = {
        notification: {
          title: notification.title,
          body: notification.body,
        },
        data: notification.data || {},
        token: user.fcm_token,
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'default',
          },
        },
      };

      const response = await admin.messaging().send(message);
      console.log('✓ Уведомление отправлено');
      return response;
    } catch (error) {
      console.error('Ошибка отправки уведомления:', error);

      if (error.code === 'messaging/invalid-registration-token' ||
          error.code === 'messaging/registration-token-not-registered') {
        User.update(userId, { fcmToken: null });
      }
    }
  }

  // Уведомление о новой задаче механику
  async notifyNewTask(mechanicId, task) {
    return this.sendNotification(mechanicId, {
      title: '📋 Новая задача',
      body: `${task.masterName || task.master_name} назначил вам: ${task.title}`,
      data: {
        type: 'new_task',
        requestId: task.id.toString(),
      },
    });
  }

  // Уведомление мастеру о завершении задачи
  async notifyTaskCompleted(masterId, task, mechanicName) {
    return this.sendNotification(masterId, {
      title: '✅ Задача выполнена',
      body: `${mechanicName} завершил "${task.title}" и отправил на проверку`,
      data: {
        type: 'task_completed',
        requestId: task.id.toString(),
      },
    });
  }

  // Уведомление механику о принятии работы
  async notifyTaskConfirmed(mechanicId, task) {
    return this.sendNotification(mechanicId, {
      title: '🎉 Работа принята',
      body: `Мастер принял вашу работу по задаче "${task.title}"`,
      data: {
        type: 'task_confirmed',
        requestId: task.id.toString(),
      },
    });
  }

  // Уведомление об изменении статуса
  async notifyStatusChange(userId, task, newStatus) {
    const statusText = {
      open: 'открыта',
      in_progress: 'в работе',
      completed: 'выполнена',
      confirmed: 'принята',
    };

    return this.sendNotification(userId, {
      title: '🔄 Статус задачи изменен',
      body: `"${task.title}" ${statusText[newStatus] || newStatus}`,
      data: {
        type: 'status_change',
        requestId: task.id.toString(),
        status: newStatus,
      },
    });
  }

  // Уведомление о комментарии мастера
  async notifyComment(mechanicId, task, comment, masterName) {
    return this.sendNotification(mechanicId, {
      title: `💬 Комментарий от ${masterName}`,
      body: `По задаче "${task.title}": ${comment}`,
      data: {
        type: 'comment',
        requestId: task.id.toString(),
      },
    });
  }

  // Уведомление о просроченной задаче
  async notifyOverdueTask(mechanicId, task) {
    return this.sendNotification(mechanicId, {
      title: '⚠️ Просроченная задача',
      body: `"${task.title}" просрочена! Завершите её как можно скорее.`,
      data: {
        type: 'overdue_task',
        requestId: task.id.toString(),
      },
    });
  }
}

const notificationService = new NotificationService();

module.exports = notificationService;
