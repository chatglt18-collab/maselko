import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  Alert,
  RefreshControl,
  Image,
  ScrollView,
  TextInput,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useAuth } from '../context/AuthContext';
import apiService from '../services/api';
import COLORS from '../utils/colors';

const MechanicRequestsScreen = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [photoBefore, setPhotoBefore] = useState(null);
  const [photoAfter, setPhotoAfter] = useState(null);

  // Поля отчета
  const [workReport, setWorkReport] = useState('');
  const [spareParts, setSpareParts] = useState('');
  const [problemsComments, setProblemsComments] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const myRequests = await apiService.getUserRequests(user.id);
      setRequests(myRequests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (error) {
      console.error('Ошибка загрузки:', error);
      Alert.alert('Ошибка', 'Не удалось загрузить заявки');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const openRequestDetail = (request) => {
    setSelectedRequest(request);
    setPhotoBefore(request.photoBefore || request.photo_before);
    setPhotoAfter(request.photoAfter || request.photo_after);
    setWorkReport(request.workReport || request.work_report || '');
    setSpareParts(request.spareParts || request.spare_parts || '');
    setProblemsComments(request.problemsComments || request.problems_comments || '');
    setDetailModalVisible(true);
  };

  const handleTakePhoto = (type) => {
    Alert.alert(
      'Выберите источник',
      '',
      [
        {
          text: 'Камера',
          onPress: () => takePhotoFromCamera(type),
        },
        {
          text: 'Галерея',
          onPress: () => pickPhotoFromGallery(type),
        },
        { text: 'Отмена', style: 'cancel' },
      ]
    );
  };

  const takePhotoFromCamera = (type) => {
    const options = {
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 1024,
      maxHeight: 1024,
    };

    launchCamera(options, (response) => {
      if (!response.didCancel && !response.error && response.assets?.[0]) {
        const uri = response.assets[0].uri;
        if (type === 'before') {
          setPhotoBefore(uri);
        } else {
          setPhotoAfter(uri);
        }
      }
    });
  };

  const pickPhotoFromGallery = (type) => {
    const options = {
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 1024,
      maxHeight: 1024,
    };

    launchImageLibrary(options, (response) => {
      if (!response.didCancel && !response.error && response.assets?.[0]) {
        const uri = response.assets[0].uri;
        if (type === 'before') {
          setPhotoBefore(uri);
        } else {
          setPhotoAfter(uri);
        }
      }
    });
  };

  const handleStartWork = async () => {
    if (!photoBefore) {
      Alert.alert('Ошибка', 'Сначала сделайте фото ДО ремонта');
      return;
    }

    try {
      await apiService.updateRequest(selectedRequest.id, {
        status: 'in_progress',
        photoBefore: photoBefore,
      });
      Alert.alert('Успешно', 'Работа начата!');
      loadData();
      setDetailModalVisible(false);
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось начать работу');
    }
  };

  const handleCompleteWork = async () => {
    if (!photoAfter) {
      Alert.alert('Ошибка', 'Сделайте фото ПОСЛЕ ремонта');
      return;
    }

    if (!workReport.trim()) {
      Alert.alert('Ошибка', 'Заполните отчет о проделанной работе');
      return;
    }

    Alert.alert(
      'Завершение работы',
      'Завершить и отправить заявку на проверку?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Завершить',
          onPress: async () => {
            try {
              await apiService.updateRequest(selectedRequest.id, {
                status: 'completed',
                photoAfter: photoAfter,
                completedAt: new Date().toISOString(),
                workReport: workReport.trim(),
                spareParts: spareParts.trim(),
                problemsComments: problemsComments.trim(),
              });
              Alert.alert('Успешно', 'Заявка завершена и отправлена!');
              loadData();
              setDetailModalVisible(false);
            } catch (error) {
              Alert.alert('Ошибка', 'Не удалось завершить работу');
            }
          },
        },
      ]
    );
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'open': return 'Новая';
      case 'in_progress': return 'В работе';
      case 'completed': return 'На проверке';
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

  const renderRequest = ({ item }) => (
    <TouchableOpacity
      style={[styles.requestCard, item.status === 'open' && styles.requestCardNew]}
      onPress={() => openRequestDetail(item)}
    >
      <View style={styles.requestHeader}>
        <Text style={styles.requestTitle}>{item.title}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>
      {item.description && (
        <Text style={styles.requestDescription} numberOfLines={2}>
          {item.description}
        </Text>
      )}
      <Text style={styles.requestMaster}>От: {item.masterName || item.master_name}</Text>
      <Text style={styles.requestDate}>{formatDateTime(item.createdAt || item.created_at)}</Text>
    </TouchableOpacity>
  );

  const activeRequests = requests.filter(r => r.status !== 'confirmed');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Мои заявки</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{activeRequests.length}</Text>
        </View>
      </View>

      <FlatList
        data={requests}
        renderItem={renderRequest}
        keyExtractor={(item) => item.id.toString()}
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

      {/* Модал деталей заявки */}
      <Modal visible={detailModalVisible} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
              <Text style={styles.backButton}>← Назад</Text>
            </TouchableOpacity>
          </View>

          {selectedRequest && (
            <ScrollView style={styles.modalContent}>
              <Text style={styles.modalTitle}>{selectedRequest.title}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedRequest.status), alignSelf: 'flex-start' }]}>
                <Text style={styles.statusText}>{getStatusText(selectedRequest.status)}</Text>
              </View>

              {selectedRequest.description && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Описание:</Text>
                  <Text style={styles.descriptionText}>{selectedRequest.description}</Text>
                </View>
              )}

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>От кого:</Text>
                <Text style={styles.infoText}>{selectedRequest.masterName || selectedRequest.master_name}</Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Создана:</Text>
                <Text style={styles.infoText}>{formatDateTime(selectedRequest.createdAt || selectedRequest.created_at)}</Text>
              </View>

              {/* Фото ДО */}
              <View style={styles.photoSection}>
                <Text style={styles.sectionTitle}>Фото ДО ремонта:</Text>
                {photoBefore ? (
                  <View>
                    <Image source={{ uri: photoBefore }} style={styles.photo} />
                    {selectedRequest.status === 'open' && (
                      <TouchableOpacity
                        style={styles.retakeButton}
                        onPress={() => handleTakePhoto('before')}
                      >
                        <Text style={styles.retakeButtonText}>Переснять</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={() => handleTakePhoto('before')}
                  >
                    <Text style={styles.photoButtonIcon}>📷</Text>
                    <Text style={styles.photoButtonText}>Сделать фото ДО</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Фото ПОСЛЕ и отчеты */}
              {(selectedRequest.status === 'in_progress' || selectedRequest.status === 'completed' || selectedRequest.status === 'confirmed') && (
                <>
                  <View style={styles.photoSection}>
                    <Text style={styles.sectionTitle}>Фото ПОСЛЕ ремонта:</Text>
                    {photoAfter ? (
                      <View>
                        <Image source={{ uri: photoAfter }} style={styles.photo} />
                        {selectedRequest.status === 'in_progress' && (
                          <TouchableOpacity
                            style={styles.retakeButton}
                            onPress={() => handleTakePhoto('after')}
                          >
                            <Text style={styles.retakeButtonText}>Переснять</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.photoButton}
                        onPress={() => handleTakePhoto('after')}
                      >
                        <Text style={styles.photoButtonIcon}>📷</Text>
                        <Text style={styles.photoButtonText}>Сделать фото ПОСЛЕ</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Отчет о проделанной работе */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Отчет о проделанной работе: *</Text>
                    {selectedRequest.status === 'in_progress' ? (
                      <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Опишите выполненные работы..."
                        value={workReport}
                        onChangeText={setWorkReport}
                        multiline
                        numberOfLines={4}
                      />
                    ) : (
                      <Text style={styles.infoText}>{workReport || 'Не указано'}</Text>
                    )}
                  </View>

                  {/* Использованные запчасти */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Использованные запчасти:</Text>
                    {selectedRequest.status === 'in_progress' ? (
                      <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Список использованных запчастей..."
                        value={spareParts}
                        onChangeText={setSpareParts}
                        multiline
                        numberOfLines={3}
                      />
                    ) : (
                      <Text style={styles.infoText}>{spareParts || 'Не указано'}</Text>
                    )}
                  </View>

                  {/* Комментарии о проблемах */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Комментарии о проблемах:</Text>
                    {selectedRequest.status === 'in_progress' ? (
                      <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Дополнительные комментарии или проблемы..."
                        value={problemsComments}
                        onChangeText={setProblemsComments}
                        multiline
                        numberOfLines={3}
                      />
                    ) : (
                      <Text style={styles.infoText}>{problemsComments || 'Не указано'}</Text>
                    )}
                  </View>
                </>
              )}

              {/* Кнопки действий */}
              {selectedRequest.status === 'open' && (
                <TouchableOpacity
                  style={[styles.actionButton, !photoBefore && styles.actionButtonDisabled]}
                  onPress={handleStartWork}
                  disabled={!photoBefore}
                >
                  <Text style={styles.actionButtonText}>НАЧАТЬ РАБОТУ</Text>
                </TouchableOpacity>
              )}

              {selectedRequest.status === 'in_progress' && (
                <TouchableOpacity
                  style={[styles.actionButton, styles.completeButton, (!photoAfter || !workReport.trim()) && styles.actionButtonDisabled]}
                  onPress={handleCompleteWork}
                  disabled={!photoAfter || !workReport.trim()}
                >
                  <Text style={styles.actionButtonText}>ЗАВЕРШИТЬ И ОТПРАВИТЬ</Text>
                </TouchableOpacity>
              )}

              {selectedRequest.status === 'completed' && (
                <View style={styles.waitingContainer}>
                  <Text style={styles.waitingText}>⏳ Ожидает проверки</Text>
                </View>
              )}

              {selectedRequest.status === 'confirmed' && (
                <View style={styles.confirmedContainer}>
                  <Text style={styles.confirmedText}>✅ Работа принята</Text>
                  <Text style={styles.confirmedDate}>
                    {formatDateTime(selectedRequest.confirmedAt || selectedRequest.confirmed_at)}
                  </Text>
                </View>
              )}
            </ScrollView>
          )}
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
    alignItems: 'center',
    padding: 15,
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textLight,
    flex: 1,
  },
  badge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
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
  requestCardNew: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.danger,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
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
  requestDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  requestMaster: {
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
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    backgroundColor: COLORS.primary,
    padding: 15,
    paddingTop: 50,
  },
  backButton: {
    color: COLORS.textLight,
    fontSize: 16,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 5,
    fontWeight: '600',
  },
  descriptionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  infoText: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  photoSection: {
    marginTop: 25,
  },
  photoButton: {
    backgroundColor: COLORS.cardBackground,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 30,
    alignItems: 'center',
  },
  photoButtonIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  photoButtonText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    resizeMode: 'cover',
  },
  retakeButton: {
    padding: 10,
    alignItems: 'center',
  },
  retakeButtonText: {
    color: COLORS.primary,
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    backgroundColor: COLORS.cardBackground,
    color: COLORS.textPrimary,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  actionButton: {
    backgroundColor: COLORS.warning,
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 30,
  },
  completeButton: {
    backgroundColor: COLORS.success,
  },
  actionButtonDisabled: {
    backgroundColor: COLORS.border,
  },
  actionButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
    fontSize: 16,
  },
  waitingContainer: {
    backgroundColor: COLORS.secondary,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 30,
  },
  waitingText: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  confirmedContainer: {
    backgroundColor: '#E8F5E9',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 30,
  },
  confirmedText: {
    fontSize: 16,
    color: COLORS.success,
    fontWeight: 'bold',
  },
  confirmedDate: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
});

export default MechanicRequestsScreen;
