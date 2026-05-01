import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import apiService from '../services/api';
import COLORS from '../utils/colors';

const MasterRequestsScreen = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [mechanics, setMechanics] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [mechanicShifts, setMechanicShifts] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const allRequests = await apiService.getAllRequests();
      setRequests(allRequests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));

      const allUsers = await apiService.getUsers();
      const mechanicUsers = allUsers.filter(u => u.role === 'mechanic');

      // Получаем все смены
      const allShifts = await apiService.getAllShifts();
      setMechanicShifts(allShifts);

      const activeShifts = allShifts.filter(s => !s.endTime);
      const mechanicsWithShift = mechanicUsers.map(m => ({
        ...m,
        isOnShift: activeShifts.some(s => s.userId === m.id),
      }));

      setMechanics(mechanicsWithShift);
    } catch (error) {
      console.error('Ошибка загрузки:', error);
      Alert.alert('Ошибка', 'Не удалось загрузить данные');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const handleCreateRequest = async () => {
    if (!title.trim()) {
      Alert.alert('Ошибка', 'Введите название заявки');
      return;
    }
    if (!selectedMechanic) {
      Alert.alert('Ошибка', 'Выберите механика');
      return;
    }

    try {
      const requestData = {
        masterId: user.id,
        masterName: user.name,
        title: title.trim(),
        description: description.trim(),
        assignedMechanicId: selectedMechanic.id,
        status: 'open',
      };

      await apiService.createRequest(requestData);
      Alert.alert('Успешно', 'Заявка создана!');
      setModalVisible(false);
      setTitle('');
      setDescription('');
      setSelectedMechanic(null);
      loadData();
    } catch (error) {
      Alert.alert('Ошибка', error.message || 'Не удалось создать заявку');
    }
  };

  const handleConfirmRequest = async (requestId) => {
    Alert.alert(
      'Подтверждение',
      'Подтвердить выполнение работы?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Подтвердить',
          onPress: async () => {
            try {
              await apiService.updateRequest(requestId, {
                status: 'confirmed',
                confirmedAt: new Date().toISOString(),
              });
              Alert.alert('Успешно', 'Работа принята!');
              setDetailModalVisible(false);
              loadData();
            } catch (error) {
              Alert.alert('Ошибка', 'Не удалось подтвердить');
            }
          },
        },
      ]
    );
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'open': return 'Открыта';
      case 'in_progress': return 'В работе';
      case 'completed': return 'Выполнена';
      case 'confirmed': return 'Принята';
      default: return status;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return COLORS.danger;
      case 'in_progress': return COLORS.warning;
      case 'completed': return COLORS.success;
      case 'confirmed': return COLORS.textSecondary;
      default: return COLORS.textSecondary;
    }
  };

  const formatDateTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getMechanicName = (mechanicId) => {
    const mechanic = mechanics.find(m => m.id === mechanicId);
    return mechanic ? mechanic.name : 'Не назначен';
  };

  const getMechanicShiftInfo = (mechanicId) => {
    const currentShift = mechanicShifts.find(s => s.userId === mechanicId && !s.endTime);
    if (currentShift) {
      const startTime = new Date(currentShift.startTime);
      const now = new Date();
      const durationMs = now - startTime;
      const hours = Math.floor(durationMs / (1000 * 60 * 60));
      const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));

      return {
        isOnShift: true,
        startTime: formatDateTime(currentShift.startTime),
        duration: `${hours}ч ${minutes}м`
      };
    }

    const lastShift = mechanicShifts
      .filter(s => s.userId === mechanicId && s.endTime)
      .sort((a, b) => new Date(b.endTime) - new Date(a.endTime))[0];

    if (lastShift) {
      const startTime = new Date(lastShift.startTime);
      const endTime = new Date(lastShift.endTime);
      const durationMs = endTime - startTime;
      const hours = Math.floor(durationMs / (1000 * 60 * 60));
      const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));

      return {
        isOnShift: false,
        startTime: formatDateTime(lastShift.startTime),
        endTime: formatDateTime(lastShift.endTime),
        duration: `${hours}ч ${minutes}м`
      };
    }

    return null;
  };

  const renderRequest = ({ item }) => (
    <TouchableOpacity
      style={styles.requestCard}
      onPress={() => {
        setSelectedRequest(item);
        setDetailModalVisible(true);
      }}
    >
      <View style={styles.requestHeader}>
        <Text style={styles.requestTitle}>{item.title}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>
      <Text style={styles.requestMechanic}>Механик: {getMechanicName(item.assignedMechanicId)}</Text>
      <Text style={styles.requestDate}>{formatDateTime(item.createdAt)}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Заявки</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addButtonText}>+ СОЗДАТЬ</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={requests}
        renderItem={renderRequest}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Нет заявок</Text>
          </View>
        }
      />

      {/* Модал создания заявки */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Новая заявка</Text>

            <TextInput
              style={styles.input}
              placeholder="Название заявки"
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Описание проблемы"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />

            <Text style={styles.selectLabel}>Выберите механика:</Text>
            <View style={styles.mechanicsList}>
              {mechanics.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.mechanicItem,
                    selectedMechanic?.id === m.id && styles.mechanicItemSelected,
                  ]}
                  onPress={() => setSelectedMechanic(m)}
                >
                  <Text
                    style={[
                      styles.mechanicName,
                      selectedMechanic?.id === m.id && styles.mechanicNameSelected,
                    ]}
                  >
                    {m.name}
                  </Text>
                  {m.isOnShift && (
                    <View style={styles.onShiftBadge}>
                      <Text style={styles.onShiftText}>На смене</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setModalVisible(false);
                  setTitle('');
                  setDescription('');
                  setSelectedMechanic(null);
                }}
              >
                <Text style={styles.cancelButtonText}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleCreateRequest}
              >
                <Text style={styles.submitButtonText}>Создать</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модал деталей заявки */}
      <Modal visible={detailModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedRequest && (
              <>
                <Text style={styles.modalTitle}>{selectedRequest.title}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedRequest.status), alignSelf: 'flex-start', marginBottom: 15 }]}>
                  <Text style={styles.statusText}>{getStatusText(selectedRequest.status)}</Text>
                </View>

                {selectedRequest.description && (
                  <Text style={styles.detailText}>{selectedRequest.description}</Text>
                )}

                <Text style={styles.detailLabel}>Механик:</Text>
                <Text style={styles.detailValue}>{getMechanicName(selectedRequest.assignedMechanicId)}</Text>

                {(() => {
                  const shiftInfo = getMechanicShiftInfo(selectedRequest.assignedMechanicId);
                  if (shiftInfo) {
                    return (
                      <View style={styles.shiftInfoContainer}>
                        {shiftInfo.isOnShift ? (
                          <>
                            <View style={styles.shiftBadge}>
                              <Text style={styles.shiftBadgeText}>НА СМЕНЕ</Text>
                            </View>
                            <Text style={styles.shiftInfoText}>Начало смены: {shiftInfo.startTime}</Text>
                            <Text style={styles.shiftInfoText}>Длительность: {shiftInfo.duration}</Text>
                          </>
                        ) : (
                          <>
                            <Text style={styles.shiftInfoText}>Последняя смена:</Text>
                            <Text style={styles.shiftInfoText}>С {shiftInfo.startTime}</Text>
                            <Text style={styles.shiftInfoText}>До {shiftInfo.endTime}</Text>
                            <Text style={styles.shiftInfoText}>Длительность: {shiftInfo.duration}</Text>
                          </>
                        )}
                      </View>
                    );
                  }
                  return null;
                })()}

                <Text style={styles.detailLabel}>Создана:</Text>
                <Text style={styles.detailValue}>{formatDateTime(selectedRequest.createdAt)}</Text>

                {selectedRequest.completedAt && (
                  <>
                    <Text style={styles.detailLabel}>Выполнена:</Text>
                    <Text style={styles.detailValue}>{formatDateTime(selectedRequest.completedAt)}</Text>
                  </>
                )}

                {selectedRequest.photoBefore && (
                  <Text style={styles.photoIndicator}>📷 Фото ДО: прикреплено</Text>
                )}
                {selectedRequest.photoAfter && (
                  <Text style={styles.photoIndicator}>📷 Фото ПОСЛЕ: прикреплено</Text>
                )}

                {selectedRequest.status === 'completed' && (
                  <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={() => handleConfirmRequest(selectedRequest.id)}
                  >
                    <Text style={styles.confirmButtonText}>ПРИНЯТЬ РАБОТУ</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setDetailModalVisible(false)}
                >
                  <Text style={styles.closeButtonText}>Закрыть</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textLight,
  },
  addButton: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addButtonText: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  listContent: {
    padding: 15,
  },
  requestCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  requestTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: COLORS.textLight,
    fontSize: 12,
    fontWeight: 'bold',
  },
  requestMechanic: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  requestDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 50,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 15,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    marginBottom: 15,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  selectLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  mechanicsList: {
    marginBottom: 20,
  },
  mechanicItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    marginBottom: 8,
  },
  mechanicItemSelected: {
    backgroundColor: COLORS.secondary,
  },
  mechanicName: {
    fontSize: 16,
    color: COLORS.textPrimary,
    flex: 1,
  },
  mechanicNameSelected: {
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  onShiftBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  onShiftText: {
    color: COLORS.textLight,
    fontSize: 11,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    marginRight: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  },
  submitButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  submitButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
  },
  detailText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 15,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  detailValue: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  photoIndicator: {
    fontSize: 14,
    color: COLORS.success,
    marginTop: 10,
  },
  confirmButton: {
    backgroundColor: COLORS.success,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  confirmButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
    fontSize: 16,
  },
  closeButton: {
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  closeButtonText: {
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  shiftInfoContainer: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
    marginBottom: 10,
  },
  shiftBadge: {
    backgroundColor: COLORS.success,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 8,
  },
  shiftBadgeText: {
    color: COLORS.textLight,
    fontSize: 12,
    fontWeight: 'bold',
  },
  shiftInfoText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    marginTop: 3,
  },
});

export default MasterRequestsScreen;
