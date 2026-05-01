import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { Platform } from 'react-native';
import apiService from './api';

class NotificationService {
  constructor() {
    this.fcmToken = null;
  }

  async initialize() {
    try {
      // Запрос разрешения на уведомления
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (!enabled) {
        console.log('Разрешение на уведомления не получено');
        return;
      }

      // Получение FCM токена
      const token = await messaging().getToken();
      this.fcmToken = token;
      console.log('FCM Token:', token);

      // Отправка токена на сервер
      await this.sendTokenToServer(token);

      // Создание канала уведомлений для Android
      if (Platform.OS === 'android') {
        await this.createNotificationChannel();
      }

      // Обработчики уведомлений
      this.setupNotificationHandlers();

      console.log('Сервис уведомлений инициализирован');
    } catch (error) {
      console.error('Ошибка инициализации уведомлений:', error);
    }
  }

  async createNotificationChannel() {
    await notifee.createChannel({
      id: 'default',
      name: 'Заявки',
      importance: AndroidImportance.HIGH,
      sound: 'default',
    });
  }

  async sendTokenToServer(token) {
    try {
      await apiService.updateFCMToken(token);
      console.log('FCM токен отправлен на сервер');
    } catch (error) {
      console.error('Ошибка отправки FCM токена:', error);
    }
  }

  setupNotificationHandlers() {
    // Уведомление пришло когда приложение в фоне
    messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('Уведомление открыло приложение из фона:', remoteMessage);
      this.handleNotificationPress(remoteMessage);
    });

    // Уведомление пришло когда приложение было закрыто
    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('Уведомление открыло приложение из закрытого состояния:', remoteMessage);
          this.handleNotificationPress(remoteMessage);
        }
      });

    // Уведомление пришло когда приложение на переднем плане
    messaging().onMessage(async remoteMessage => {
      console.log('Получено уведомление на переднем плане:', remoteMessage);
      await this.displayNotification(remoteMessage);
    });

    // Обновление токена
    messaging().onTokenRefresh(async token => {
      console.log('FCM токен обновлен:', token);
      this.fcmToken = token;
      await this.sendTokenToServer(token);
    });
  }

  async displayNotification(remoteMessage) {
    try {
      const { title, body, data } = remoteMessage.notification || {};

      await notifee.displayNotification({
        title: title || 'Новое уведомление',
        body: body || '',
        data: remoteMessage.data,
        android: {
          channelId: 'default',
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
          sound: 'default',
        },
        ios: {
          sound: 'default',
        },
      });
    } catch (error) {
      console.error('Ошибка отображения уведомления:', error);
    }
  }

  handleNotificationPress(remoteMessage) {
    // Здесь можно добавить навигацию к конкретной заявке
    const { requestId } = remoteMessage.data || {};
    console.log('Переход к заявке:', requestId);

    // TODO: Добавить навигацию
    // navigation.navigate('RequestDetails', { id: requestId });
  }

  async getToken() {
    if (this.fcmToken) {
      return this.fcmToken;
    }

    try {
      const token = await messaging().getToken();
      this.fcmToken = token;
      return token;
    } catch (error) {
      console.error('Ошибка получения FCM токена:', error);
      return null;
    }
  }

  async deleteToken() {
    try {
      await messaging().deleteToken();
      this.fcmToken = null;
      console.log('FCM токен удален');
    } catch (error) {
      console.error('Ошибка удаления FCM токена:', error);
    }
  }
}

const notificationService = new NotificationService();

export default notificationService;
