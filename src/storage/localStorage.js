import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  USERS: 'maselko_users',
  CURRENT_USER: 'maselko_current_user',
  SHIFTS: 'maselko_shifts',
  REQUESTS: 'maselko_requests',
};

// Начальные данные пользователей
const initialUsers = [
  { id: '1', name: 'Админ', phone: 'admin', password: 'admin123', role: 'admin' },
  { id: '2', name: 'Админ 2', phone: 'admin2', password: 'admin123', role: 'admin' },
  { id: '3', name: 'Мастер Иванов', phone: 'master1', password: '1234', role: 'master' },
  { id: '4', name: 'Механик Петров', phone: 'mech1', password: '1234', role: 'mechanic' },
  { id: '5', name: 'Механик Сидоров', phone: 'mech2', password: '1234', role: 'mechanic' },
];

// Инициализация хранилища
export const initStorage = async () => {
  try {
    const users = await AsyncStorage.getItem(KEYS.USERS);
    if (!users) {
      await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(initialUsers));
    }

    const shifts = await AsyncStorage.getItem(KEYS.SHIFTS);
    if (!shifts) {
      await AsyncStorage.setItem(KEYS.SHIFTS, JSON.stringify([]));
    }

    const requests = await AsyncStorage.getItem(KEYS.REQUESTS);
    if (!requests) {
      await AsyncStorage.setItem(KEYS.REQUESTS, JSON.stringify([]));
    }
  } catch (error) {
    console.error('Ошибка инициализации хранилища:', error);
  }
};

// Пользователи
export const getUsers = async () => {
  try {
    const data = await AsyncStorage.getItem(KEYS.USERS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Ошибка получения пользователей:', error);
    return [];
  }
};

export const saveUsers = async (users) => {
  try {
    await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(users));
  } catch (error) {
    console.error('Ошибка сохранения пользователей:', error);
  }
};

export const addUser = async (user) => {
  try {
    const users = await getUsers();
    const newUser = { ...user, id: Date.now().toString() };
    users.push(newUser);
    await saveUsers(users);
    return newUser;
  } catch (error) {
    console.error('Ошибка добавления пользователя:', error);
    return null;
  }
};

export const updateUser = async (userId, updates) => {
  try {
    const users = await getUsers();
    const index = users.findIndex(u => u.id === userId);
    if (index !== -1) {
      users[index] = { ...users[index], ...updates };
      await saveUsers(users);
      return users[index];
    }
    return null;
  } catch (error) {
    console.error('Ошибка обновления пользователя:', error);
    return null;
  }
};

export const deleteUser = async (userId) => {
  try {
    const users = await getUsers();
    const filtered = users.filter(u => u.id !== userId);
    await saveUsers(filtered);
    return true;
  } catch (error) {
    console.error('Ошибка удаления пользователя:', error);
    return false;
  }
};

// Текущий пользователь
export const getCurrentUser = async () => {
  try {
    const data = await AsyncStorage.getItem(KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Ошибка получения текущего пользователя:', error);
    return null;
  }
};

export const setCurrentUser = async (user) => {
  try {
    await AsyncStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
  } catch (error) {
    console.error('Ошибка сохранения текущего пользователя:', error);
  }
};

export const logout = async () => {
  try {
    await AsyncStorage.removeItem(KEYS.CURRENT_USER);
  } catch (error) {
    console.error('Ошибка выхода:', error);
  }
};

// Смены
export const getShifts = async () => {
  try {
    const data = await AsyncStorage.getItem(KEYS.SHIFTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Ошибка получения смен:', error);
    return [];
  }
};

export const saveShifts = async (shifts) => {
  try {
    await AsyncStorage.setItem(KEYS.SHIFTS, JSON.stringify(shifts));
  } catch (error) {
    console.error('Ошибка сохранения смен:', error);
  }
};

export const startShift = async (userId, userName, receivedFrom) => {
  try {
    const shifts = await getShifts();
    const newShift = {
      id: Date.now().toString(),
      odcf: userId,
      userName: userName,
      startTime: new Date().toISOString(),
      endTime: null,
      receivedFrom: receivedFrom,
      status: 'active',
    };
    shifts.push(newShift);
    await saveShifts(shifts);
    return newShift;
  } catch (error) {
    console.error('Ошибка начала смены:', error);
    return null;
  }
};

export const endShift = async (shiftId) => {
  try {
    const shifts = await getShifts();
    const index = shifts.findIndex(s => s.id === shiftId);
    if (index !== -1) {
      shifts[index].endTime = new Date().toISOString();
      shifts[index].status = 'completed';
      await saveShifts(shifts);
      return shifts[index];
    }
    return null;
  } catch (error) {
    console.error('Ошибка завершения смены:', error);
    return null;
  }
};

export const getActiveShift = async (userId) => {
  try {
    const shifts = await getShifts();
    return shifts.find(s => s.userId === userId && s.status === 'active') || null;
  } catch (error) {
    console.error('Ошибка получения активной смены:', error);
    return null;
  }
};

export const getActiveShifts = async () => {
  try {
    const shifts = await getShifts();
    return shifts.filter(s => s.status === 'active');
  } catch (error) {
    console.error('Ошибка получения активных смен:', error);
    return [];
  }
};

// Заявки
export const getRequests = async () => {
  try {
    const data = await AsyncStorage.getItem(KEYS.REQUESTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Ошибка получения заявок:', error);
    return [];
  }
};

export const saveRequests = async (requests) => {
  try {
    await AsyncStorage.setItem(KEYS.REQUESTS, JSON.stringify(requests));
  } catch (error) {
    console.error('Ошибка сохранения заявок:', error);
  }
};

export const createRequest = async (masterId, masterName, title, description, assignedMechanicId) => {
  try {
    const requests = await getRequests();
    const newRequest = {
      id: Date.now().toString(),
      masterId: masterId,
      masterName: masterName,
      title: title,
      description: description,
      assignedMechanicId: assignedMechanicId,
      createdAt: new Date().toISOString(),
      status: 'open', // open, in_progress, completed, confirmed
      photoBefore: null,
      photoAfter: null,
      completedAt: null,
      confirmedAt: null,
    };
    requests.push(newRequest);
    await saveRequests(requests);
    return newRequest;
  } catch (error) {
    console.error('Ошибка создания заявки:', error);
    return null;
  }
};

export const updateRequest = async (requestId, updates) => {
  try {
    const requests = await getRequests();
    const index = requests.findIndex(r => r.id === requestId);
    if (index !== -1) {
      requests[index] = { ...requests[index], ...updates };
      await saveRequests(requests);
      return requests[index];
    }
    return null;
  } catch (error) {
    console.error('Ошибка обновления заявки:', error);
    return null;
  }
};

export const getRequestsByMechanic = async (mechanicId) => {
  try {
    const requests = await getRequests();
    return requests.filter(r => r.assignedMechanicId === mechanicId);
  } catch (error) {
    console.error('Ошибка получения заявок механика:', error);
    return [];
  }
};

export const getRequestsByMaster = async (masterId) => {
  try {
    const requests = await getRequests();
    return requests.filter(r => r.masterId === masterId);
  } catch (error) {
    console.error('Ошибка получения заявок мастера:', error);
    return [];
  }
};

// Отчёты
export const getMonthlyReport = async (year, month) => {
  try {
    const shifts = await getShifts();
    const requests = await getRequests();

    const filteredShifts = shifts.filter(s => {
      const date = new Date(s.startTime);
      return date.getFullYear() === year && date.getMonth() === month;
    });

    const filteredRequests = requests.filter(r => {
      const date = new Date(r.createdAt);
      return date.getFullYear() === year && date.getMonth() === month;
    });

    return {
      totalShifts: filteredShifts.length,
      totalRequests: filteredRequests.length,
      completedRequests: filteredRequests.filter(r => r.status === 'confirmed').length,
      pendingRequests: filteredRequests.filter(r => r.status !== 'confirmed').length,
      shifts: filteredShifts,
      requests: filteredRequests,
    };
  } catch (error) {
    console.error('Ошибка получения отчёта:', error);
    return null;
  }
};

export default {
  initStorage,
  getUsers,
  saveUsers,
  addUser,
  updateUser,
  deleteUser,
  getCurrentUser,
  setCurrentUser,
  logout,
  getShifts,
  saveShifts,
  startShift,
  endShift,
  getActiveShift,
  getActiveShifts,
  getRequests,
  saveRequests,
  createRequest,
  updateRequest,
  getRequestsByMechanic,
  getRequestsByMaster,
  getMonthlyReport,
};
