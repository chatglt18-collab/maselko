import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import apiService from '../services/api';
import COLORS from '../utils/colors';

const ShiftScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [activeShift, setActiveShift] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [allShifts, setAllShifts] = useState([]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const allUsers = await apiService.getUsers();
      setUsers(allUsers);

      try {
        const shift = await apiService.getActiveShift();
        setActiveShift(shift);
      } catch (error) {
        setActiveShift(null);
      }

      try {
        const shifts = await apiService.getAllShifts();
        const activeShifts = shifts.filter(s => !s.endTime);
        setAllShifts(activeShifts);
      } catch (error) {
        setAllShifts([]);
      }
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  const handleStartShift = async () => {
    try {
      const newShift = await apiService.startShift();
      setActiveShift(newShift);
      Alert.alert('Успешно', 'Смена начата!');
      loadData();
    } catch (error) {
      Alert.alert('Ошибка', error.message || 'Не удалось начать смену');
    }
  };

  const handleEndShift = async () => {
    Alert.alert(
      'Завершение смены',
      'Вы уверены, что хотите завершить смену?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Завершить',
          onPress: async () => {
            try {
              await apiService.endShift(activeShift.id);
              setActiveShift(null);
              Alert.alert('Успешно', 'Смена завершена!');
              loadData();
            } catch (error) {
              Alert.alert('Ошибка', error.message || 'Не удалось завершить смену');
            }
          },
        },
      ]
    );
  };

  const formatTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('ru-RU');
  };

  const getUserName = (userId) => {
    const foundUser = users.find(u => u.id === userId);
    return foundUser ? foundUser.name : 'Неизвестно';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Загрузка...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Здравствуйте,</Text>
        <Text style={styles.userName}>{user.name}</Text>
        <Text style={styles.roleText}>
          {user.role === 'master' ? 'Сменный мастер' : 'Механик'}
        </Text>
      </View>

      {activeShift ? (
        <View style={styles.activeShiftCard}>
          <View style={styles.statusIndicator} />
          <Text style={styles.activeShiftTitle}>Вы на смене</Text>
          <Text style={styles.shiftInfo}>
            Начало: {formatDate(activeShift.startTime)} в {formatTime(activeShift.startTime)}
          </Text>
          <TouchableOpacity style={styles.endButton} onPress={handleEndShift}>
            <Text style={styles.endButtonText}>ЗАВЕРШИТЬ СМЕНУ</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.startShiftCard}>
          <Text style={styles.startShiftTitle}>Начать смену</Text>
          <Text style={styles.selectLabel}>Нажмите кнопку, чтобы начать смену</Text>

          <TouchableOpacity style={styles.startButton} onPress={handleStartShift}>
            <Text style={styles.startButtonText}>НАЧАТЬ СМЕНУ</Text>
          </TouchableOpacity>
        </View>
      )}

      {allShifts.length > 0 && (
        <View style={styles.onShiftSection}>
          <Text style={styles.sectionTitle}>Сейчас на смене:</Text>
          {allShifts.map((shift) => (
            <View key={shift.id} style={styles.onShiftItem}>
              <View style={styles.onlineIndicator} />
              <Text style={styles.onShiftName}>{getUserName(shift.userId)}</Text>
              <Text style={styles.onShiftTime}>с {formatTime(shift.startTime)}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  header: {
    backgroundColor: COLORS.primary,
    padding: 20,
    paddingTop: 40,
  },
  welcomeText: {
    fontSize: 16,
    color: COLORS.textLight,
    opacity: 0.8,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.textLight,
    marginTop: 5,
  },
  roleText: {
    fontSize: 14,
    color: COLORS.secondary,
    marginTop: 5,
  },
  activeShiftCard: {
    backgroundColor: COLORS.cardBackground,
    margin: 15,
    padding: 20,
    borderRadius: 15,
    borderLeftWidth: 5,
    borderLeftColor: COLORS.success,
  },
  statusIndicator: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
  },
  activeShiftTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.success,
    marginBottom: 15,
  },
  shiftInfo: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  endButton: {
    backgroundColor: COLORS.danger,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 15,
  },
  endButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
    fontSize: 16,
  },
  startShiftCard: {
    backgroundColor: COLORS.cardBackground,
    margin: 15,
    padding: 20,
    borderRadius: 15,
  },
  startShiftTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 15,
  },
  selectLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 20,
  },
  startButton: {
    backgroundColor: COLORS.success,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  startButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
    fontSize: 16,
  },
  onShiftSection: {
    backgroundColor: COLORS.cardBackground,
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 15,
  },
  onShiftItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  onlineIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.success,
    marginRight: 10,
  },
  onShiftName: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  onShiftTime: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});

export default ShiftScreen;
