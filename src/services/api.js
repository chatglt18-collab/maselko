import AsyncStorage from '@react-native-async-storage/async-storage';

// Измените этот URL на IP вашего сервера
const API_URL = 'http://185.100.157.103:3000/api';

// Ключ для хранения токена
const TOKEN_KEY = '@auth_token';

class ApiService {
  constructor() {
    this.baseURL = API_URL;
    this.token = null;
  }

  async init() {
    try {
      this.token = await AsyncStorage.getItem(TOKEN_KEY);
    } catch (error) {
      console.error('Ошибка загрузки токена:', error);
    }
  }

  async setToken(token) {
    this.token = token;
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (error) {
      console.error('Ошибка сохранения токена:', error);
    }
  }

  async clearToken() {
    this.token = null;
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch (error) {
      console.error('Ошибка удаления токена:', error);
    }
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      console.log('[API] Request:', url, JSON.stringify(options));

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 секунд timeout

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.log('[API] Response status:', response.status);

      let data;
      try {
        data = await response.json();
        console.log('[API] Response data:', JSON.stringify(data));
      } catch (parseError) {
        console.error('[API] JSON parse error:', parseError);
        throw new Error('Сервер вернул некорректные данные');
      }

      if (!response.ok) {
        throw new Error(data.error || 'Ошибка сервера');
      }

      return data;
    } catch (error) {
      console.error('[API] Error:', error);
      console.error('[API] Error type:', error.name);
      console.error('[API] Error message:', error.message);

      if (error.name === 'AbortError') {
        throw new Error('Превышено время ожидания ответа от сервера');
      }

      if (error.message === 'Network request failed') {
        throw new Error('Не удалось подключиться к серверу. Проверьте интернет-соединение.');
      }

      throw error;
    }
  }

  // Auth endpoints
  async login(phone, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    });

    if (data.token) {
      await this.setToken(data.token);
    }

    return data;
  }

  async register(userData) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (data.token) {
      await this.setToken(data.token);
    }

    return data;
  }

  async getMe() {
    return this.request('/auth/me');
  }

  async logout() {
    await this.clearToken();
  }

  async updateFCMToken(fcmToken) {
    return this.request('/auth/fcm-token', {
      method: 'POST',
      body: JSON.stringify({ fcmToken }),
    });
  }

  // Users endpoints
  async getUsers() {
    return this.request('/users');
  }

  async getUserById(id) {
    return this.request(`/users/${id}`);
  }

  async createUser(userData) {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async updateUser(id, userData) {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  async deleteUser(id) {
    return this.request(`/users/${id}`, {
      method: 'DELETE',
    });
  }

  // Shifts endpoints
  async getAllShifts() {
    return this.request('/shifts');
  }

  async getShiftById(id) {
    return this.request(`/shifts/${id}`);
  }

  async getUserShifts(userId) {
    return this.request(`/shifts/user/${userId}`);
  }

  async getActiveShift() {
    return this.request('/shifts/active');
  }

  async startShift() {
    return this.request('/shifts/start', {
      method: 'POST',
    });
  }

  async endShift(id) {
    return this.request(`/shifts/${id}/end`, {
      method: 'PUT',
    });
  }

  async deleteShift(id) {
    return this.request(`/shifts/${id}`, {
      method: 'DELETE',
    });
  }

  // Requests endpoints
  async getAllRequests() {
    return this.request('/requests');
  }

  async getRequestById(id) {
    return this.request(`/requests/${id}`);
  }

  async getUserRequests(userId) {
    return this.request(`/requests/user/${userId}`);
  }

  async getShiftRequests(shiftId) {
    return this.request(`/requests/shift/${shiftId}`);
  }

  async createRequest(requestData) {
    return this.request('/requests', {
      method: 'POST',
      body: JSON.stringify(requestData),
    });
  }

  async updateRequest(id, requestData) {
    return this.request(`/requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(requestData),
    });
  }

  async deleteRequest(id) {
    return this.request(`/requests/${id}`, {
      method: 'DELETE',
    });
  }

  async addPhoto(requestId, photoUri) {
    return this.request('/requests/photos', {
      method: 'POST',
      body: JSON.stringify({ requestId, photoUri }),
    });
  }

  async deletePhoto(photoId) {
    return this.request(`/requests/photos/${photoId}`, {
      method: 'DELETE',
    });
  }

  // Stats endpoints
  async getWorkersStats() {
    return this.request('/stats/workers');
  }

  async getSummaryStats() {
    return this.request('/stats/summary');
  }

  async exportReport(startDate, endDate) {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/stats/export${query}`);
  }
}

const apiService = new ApiService();

export default apiService;
