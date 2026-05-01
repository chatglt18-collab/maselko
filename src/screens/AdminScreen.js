import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import apiService from '../services/api';
import COLORS from '../utils/colors';

const AdminScreen = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Модал добавления пользователя
  const [userModalVisible, setUserModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState('worker');
  const [userSpecialization, setUserSpecialization] = useState('');

  // Список специальностей
  const SPECIALIZATIONS = [
    'Инженер КИП и А',
    'Механик',
    'Электрик',
    'Сантехник',
    'Холодильщик',
    'Технолог смены',
    'Мастер смены',
  ];

  // Модал создания задачи
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [selectedMechanic, setSelectedMechanic] = useState(null);

  // Модал деталей задачи
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Статистика
  const [workersStats, setWorkersStats] = useState([]);
  const [summaryStats, setSummaryStats] = useState(null);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [workerDetailVisible, setWorkerDetailVisible] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    try {
      // Загружаем пользователей
      const usersData = await apiService.getUsers();
      setUsers(usersData);

      // Фильтруем работников (worker)
      const workersData = usersData.filter(u => u.role === 'worker');
      setMechanics(workersData);

      // Загружаем задачи если на вкладке "Задачи"
      if (activeTab === 'tasks') {
        const requestsData = await apiService.getAllRequests();
        setRequests(requestsData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      }

      // Загружаем статистику если на вкладке "Отчёты"
      if (activeTab === 'reports') {
        const [workers, summary] = await Promise.all([
          apiService.getWorkersStats(),
          apiService.getSummaryStats(),
        ]);
        setWorkersStats(workers);
        setSummaryStats(summary);
      }
    } catch (error) {
      console.error('Ошибка загрузки данных:', error);
      Alert.alert('Ошибка', 'Не удалось загрузить данные');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [activeTab]);

  const openAddUserModal = () => {
    setEditingUser(null);
    setUserName('');
    setUserPhone('');
    setUserPassword('');
    setUserRole('worker');
    setUserSpecialization('');
    setUserModalVisible(true);
  };

  const openEditUserModal = (userToEdit) => {
    setEditingUser(userToEdit);
    setUserName(userToEdit.name);
    setUserPhone(userToEdit.phone);
    setUserPassword('');
    setUserRole(userToEdit.role);
    setUserSpecialization(userToEdit.specialization || '');
    setUserModalVisible(true);
  };

  const handleSaveUser = async () => {
    if (!userName.trim() || !userPhone.trim()) {
      Alert.alert('Ошибка', 'Заполните ФИО и логин');
      return;
    }

    if (!editingUser && !userPassword.trim()) {
      Alert.alert('Ошибка', 'Введите пароль для нового пользователя');
      return;
    }

    if (userRole === 'worker' && !userSpecialization) {
      Alert.alert('Ошибка', 'Выберите специальность для работника');
      return;
    }

    try {
      if (editingUser) {
        const updateData = {
          name: userName.trim(),
          phone: userPhone.trim(),
          role: userRole,
          specialization: userRole === 'worker' ? userSpecialization : null,
        };
        if (userPassword.trim()) {
          updateData.password = userPassword.trim();
        }
        await apiService.updateUser(editingUser.id, updateData);
        Alert.alert('Успешно', 'Пользователь обновлён');
      } else {
        await apiService.createUser({
          name: userName.trim(),
          phone: userPhone.trim(),
          password: userPassword.trim(),
          role: userRole,
          specialization: userRole === 'worker' ? userSpecialization : null,
        });
        Alert.alert('Успешно', 'Пользователь добавлен');
      }
      setUserModalVisible(false);
      loadData();
    } catch (error) {
      Alert.alert('Ошибка', error.message || 'Не удалось сохранить');
    }
  };

  const handleDeleteUser = (userId, userName) => {
    Alert.alert(
      'Удаление',
      `Удалить пользователя "${userName}"?`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.deleteUser(userId);
              Alert.alert('Успешно', 'Пользователь удалён');
              loadData();
            } catch (error) {
              Alert.alert('Ошибка', error.message || 'Не удалось удалить');
            }
          },
        },
      ]
    );
  };

  const handleCreateTask = async () => {
    if (!taskTitle.trim()) {
      Alert.alert('Ошибка', 'Введите название задачи');
      return;
    }
    if (!selectedMechanic) {
      Alert.alert('Ошибка', 'Выберите механика');
      return;
    }

    try {
      console.log('[AdminScreen] User object:', user);
      console.log('[AdminScreen] Creating request with:', {
        masterId: user.id,
        masterName: user.name,
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        assignedMechanicId: selectedMechanic.id,
      });

      await apiService.createRequest({
        masterId: user.id,
        masterName: user.name,
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        assignedMechanicId: selectedMechanic.id,
      });

      Alert.alert('Успешно', 'Задача создана!');
      setTaskModalVisible(false);
      setTaskTitle('');
      setTaskDescription('');
      setSelectedMechanic(null);
      loadData();
    } catch (error) {
      Alert.alert('Ошибка', error.message || 'Не удалось создать задачу');
    }
  };

  const handleDeleteRequest = (requestId, requestTitle) => {
    Alert.alert(
      'Удаление',
      `Удалить задачу "${requestTitle}"?`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.deleteRequest(requestId);
              Alert.alert('Успешно', 'Задача удалена');
              setDetailModalVisible(false);
              loadData();
            } catch (error) {
              Alert.alert('Ошибка', error.message || 'Не удалось удалить');
            }
          },
        },
      ]
    );
  };

  const handleExportReport = async () => {
    try {
      // Генерируем текстовый отчет локально
      let report = '='.repeat(50) + '\n';
      report += 'ОТЧЕТ О РАБОТЕ СОТРУДНИКОВ\n';
      report += '='.repeat(50) + '\n\n';
      report += `Дата: ${new Date().toLocaleString('ru-RU')}\n\n`;

      if (summaryStats) {
        report += '--- СВОДКА ---\n';
        report += `Всего работников: ${summaryStats.workers?.total || 0}\n`;
        report += `На смене: ${summaryStats.workers?.onShift || 0}\n`;
        report += `Задач в работе: ${summaryStats.tasks?.inProgress || 0}\n`;
        report += `Выполнено сегодня: ${summaryStats.today?.tasksCompleted || 0}\n\n`;
      }

      report += '--- РАБОТНИКИ ---\n\n';

      workersStats.forEach((worker, index) => {
        report += `${index + 1}. ${worker.name}\n`;
        report += `   Специальность: ${worker.specialization || '-'}\n`;
        report += `   Статус: ${worker.isOnShift ? 'НА СМЕНЕ' : 'Не на смене'}\n`;
        if (worker.isOnShift && worker.activeShift) {
          report += `   Начало смены: ${formatDateTime(worker.activeShift.startTime)}\n`;
        }
        report += `   Выполнено задач: ${worker.stats?.confirmedTasks || 0}\n`;
        report += `   Смен за месяц: ${worker.stats?.shiftsThisMonth || 0}\n`;

        if (worker.currentTasks.length > 0) {
          report += `   Текущие задачи:\n`;
          worker.currentTasks.forEach(task => {
            report += `      - ${task.title} (${getStatusText(task.status)})\n`;
          });
        }

        if (worker.completedTasks.length > 0) {
          report += `   Последние выполненные:\n`;
          worker.completedTasks.slice(0, 3).forEach(task => {
            report += `      - ${task.title}\n`;
            if (task.workReport) {
              report += `        Отчет: ${task.workReport}\n`;
            }
          });
        }
        report += '\n';
      });

      // Показываем отчет в Alert (можно скопировать)
      Alert.alert(
        'Отчет сформирован',
        'Отчет готов. Нажмите "Показать" чтобы просмотреть.',
        [
          { text: 'Отмена', style: 'cancel' },
          {
            text: 'Показать',
            onPress: () => {
              Alert.alert('Отчёт', report.substring(0, 2000) + (report.length > 2000 ? '\n...(отчет обрезан)' : ''));
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось сформировать отчет');
    }
  };

  const getRoleText = (role) => {
    switch (role) {
      case 'admin': return 'Админ';
      case 'worker': return 'Работник';
      default: return role;
    }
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
    const mechanic = users.find(m => m.id === mechanicId);
    return mechanic ? mechanic.name : 'Не назначен';
  };

  const renderUserItem = ({ item }) => (
    <View style={styles.userCard}>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name}</Text>
        <Text style={styles.userRole}>
          {item.specialization || getRoleText(item.role)}
        </Text>
        <Text style={styles.userPhone}>Логин: {item.phone}</Text>
      </View>
      <View style={styles.userActions}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => openEditUserModal(item)}
        >
          <Text style={styles.editButtonText}>✏️</Text>
        </TouchableOpacity>
        {item.role !== 'admin' && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteUser(item.id, item.name)}
          >
            <Text style={styles.deleteButtonText}>🗑️</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderRequestItem = ({ item }) => (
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
        <View>
          <Text style={styles.headerTitle}>Админ-панель</Text>
          <Text style={styles.headerSubtitle}>{user.name}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutText}>Выйти</Text>
        </TouchableOpacity>
      </View>

      {/* Вкладки */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'users' && styles.tabActive]}
          onPress={() => setActiveTab('users')}
        >
          <Text style={[styles.tabText, activeTab === 'users' && styles.tabTextActive]}>
            Сотрудники
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'tasks' && styles.tabActive]}
          onPress={() => setActiveTab('tasks')}
        >
          <Text style={[styles.tabText, activeTab === 'tasks' && styles.tabTextActive]}>
            Задачи
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'reports' && styles.tabActive]}
          onPress={() => setActiveTab('reports')}
        >
          <Text style={[styles.tabText, activeTab === 'reports' && styles.tabTextActive]}>
            Отчёты
          </Text>
        </TouchableOpacity>
      </View>

      {/* Контент вкладки Сотрудники */}
      {activeTab === 'users' && (
        <View style={styles.content}>
          <TouchableOpacity style={styles.addButton} onPress={openAddUserModal}>
            <Text style={styles.addButtonText}>+ Добавить сотрудника</Text>
          </TouchableOpacity>

          <FlatList
            data={users}
            renderItem={renderUserItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          />
        </View>
      )}

      {/* Контент вкладки Задачи */}
      {activeTab === 'tasks' && (
        <View style={styles.content}>
          <TouchableOpacity style={styles.addButton} onPress={() => setTaskModalVisible(true)}>
            <Text style={styles.addButtonText}>+ Создать задачу</Text>
          </TouchableOpacity>

          <FlatList
            data={requests}
            renderItem={renderRequestItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Нет задач</Text>
              </View>
            }
          />
        </View>
      )}

      {/* Контент вкладки Отчёты */}
      {activeTab === 'reports' && (
        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Сводная статистика */}
          {summaryStats && (
            <View style={styles.summaryContainer}>
              <Text style={styles.reportTitle}>Сводка</Text>
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{summaryStats.workers?.onShift || 0}</Text>
                  <Text style={styles.summaryLabel}>На смене</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{summaryStats.tasks?.open || 0}</Text>
                  <Text style={styles.summaryLabel}>Новых задач</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{summaryStats.tasks?.inProgress || 0}</Text>
                  <Text style={styles.summaryLabel}>В работе</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryNumber}>{summaryStats.today?.tasksCompleted || 0}</Text>
                  <Text style={styles.summaryLabel}>Сделано сегодня</Text>
                </View>
              </View>
            </View>
          )}

          {/* Список работников */}
          <View style={styles.reportContainer}>
            <Text style={styles.reportTitle}>Работники ({workersStats.length})</Text>
            {workersStats.map((worker) => (
              <TouchableOpacity
                key={worker.id}
                style={styles.workerStatCard}
                onPress={() => {
                  setSelectedWorker(worker);
                  setWorkerDetailVisible(true);
                }}
              >
                <View style={styles.workerStatHeader}>
                  <View style={styles.workerStatInfo}>
                    <Text style={styles.workerStatName}>{worker.name}</Text>
                    <Text style={styles.workerStatSpec}>{worker.specialization || 'Работник'}</Text>
                  </View>
                  <View style={[
                    styles.shiftIndicator,
                    { backgroundColor: worker.isOnShift ? COLORS.success : COLORS.border }
                  ]}>
                    <Text style={styles.shiftIndicatorText}>
                      {worker.isOnShift ? 'НА СМЕНЕ' : 'НЕ НА СМЕНЕ'}
                    </Text>
                  </View>
                </View>

                {worker.isOnShift && worker.activeShift && (
                  <Text style={styles.workerStatShift}>
                    Начало смены: {formatDateTime(worker.activeShift.startTime)}
                  </Text>
                )}

                <View style={styles.workerStatTasks}>
                  {worker.currentTasks.length > 0 ? (
                    <>
                      <Text style={styles.currentTaskLabel}>Текущая задача:</Text>
                      <Text style={styles.currentTaskText}>
                        {worker.currentTasks[0].title}
                        {worker.currentTasks[0].status === 'in_progress' && ' (в работе)'}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.noTaskText}>Нет активных задач</Text>
                  )}
                </View>

                <View style={styles.workerStatNumbers}>
                  <Text style={styles.workerStatNum}>
                    Выполнено: {worker.stats?.confirmedTasks || 0}
                  </Text>
                  <Text style={styles.workerStatNum}>
                    Смен за месяц: {worker.stats?.shiftsThisMonth || 0}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Кнопка экспорта */}
          <TouchableOpacity
            style={styles.exportButton}
            onPress={handleExportReport}
          >
            <Text style={styles.exportButtonText}>Экспортировать отчёт</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Модал добавления/редактирования пользователя */}
      <Modal visible={userModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingUser ? 'Редактирование' : 'Новый сотрудник'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="ФИО"
              value={userName}
              onChangeText={setUserName}
            />

            <TextInput
              style={styles.input}
              placeholder="Логин"
              value={userPhone}
              onChangeText={setUserPhone}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder={editingUser ? "Новый пароль (оставьте пустым, чтобы не менять)" : "Пароль"}
              value={userPassword}
              onChangeText={setUserPassword}
              secureTextEntry
            />

            <Text style={styles.roleLabel}>Роль:</Text>
            <View style={styles.roleSelector}>
              {['worker', 'admin'].map((role) => (
                <TouchableOpacity
                  key={role}
                  style={[
                    styles.roleOption,
                    userRole === role && styles.roleOptionSelected,
                  ]}
                  onPress={() => setUserRole(role)}
                >
                  <Text
                    style={[
                      styles.roleOptionText,
                      userRole === role && styles.roleOptionTextSelected,
                    ]}
                  >
                    {getRoleText(role)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {userRole === 'worker' && (
              <>
                <Text style={styles.roleLabel}>Специальность:</Text>
                <ScrollView style={styles.specializationList} nestedScrollEnabled>
                  {SPECIALIZATIONS.map((spec) => (
                    <TouchableOpacity
                      key={spec}
                      style={[
                        styles.specializationItem,
                        userSpecialization === spec && styles.specializationItemSelected,
                      ]}
                      onPress={() => setUserSpecialization(spec)}
                    >
                      <Text
                        style={[
                          styles.specializationText,
                          userSpecialization === spec && styles.specializationTextSelected,
                        ]}
                      >
                        {spec}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setUserModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveUser}
              >
                <Text style={styles.saveButtonText}>Сохранить</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модал создания задачи */}
      <Modal visible={taskModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Новая задача</Text>

            <TextInput
              style={styles.input}
              placeholder="Название задачи"
              value={taskTitle}
              onChangeText={setTaskTitle}
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Описание"
              value={taskDescription}
              onChangeText={setTaskDescription}
              multiline
              numberOfLines={3}
            />

            <Text style={styles.selectLabel}>Выберите сотрудника:</Text>
            <ScrollView style={styles.mechanicsList}>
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
                  {m.specialization && (
                    <Text style={styles.mechanicSpecialization}>
                      {m.specialization}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setTaskModalVisible(false);
                  setTaskTitle('');
                  setTaskDescription('');
                  setSelectedMechanic(null);
                }}
              >
                <Text style={styles.cancelButtonText}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleCreateTask}
              >
                <Text style={styles.saveButtonText}>Создать</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модал деталей задачи */}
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

                <Text style={styles.detailLabel}>Исполнитель:</Text>
                <Text style={styles.detailValue}>{getMechanicName(selectedRequest.assignedMechanicId)}</Text>

                <Text style={styles.detailLabel}>Создана:</Text>
                <Text style={styles.detailValue}>{formatDateTime(selectedRequest.createdAt)}</Text>

                {selectedRequest.completedAt && (
                  <>
                    <Text style={styles.detailLabel}>Выполнена:</Text>
                    <Text style={styles.detailValue}>{formatDateTime(selectedRequest.completedAt)}</Text>
                  </>
                )}

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteRequest(selectedRequest.id, selectedRequest.title)}
                  >
                    <Text style={styles.deleteButtonText}>Удалить</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => setDetailModalVisible(false)}
                  >
                    <Text style={styles.closeButtonText}>Закрыть</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Модал деталей работника */}
      <Modal visible={workerDetailVisible} animationType="slide">
        <View style={styles.fullModalContainer}>
          <View style={styles.fullModalHeader}>
            <TouchableOpacity onPress={() => setWorkerDetailVisible(false)}>
              <Text style={styles.backButtonText}>← Назад</Text>
            </TouchableOpacity>
            <Text style={styles.fullModalTitle}>Детали работника</Text>
          </View>

          {selectedWorker && (
            <ScrollView style={styles.fullModalContent}>
              {/* Информация о работнике */}
              <View style={styles.workerDetailHeader}>
                <Text style={styles.workerDetailName}>{selectedWorker.name}</Text>
                <Text style={styles.workerDetailSpec}>{selectedWorker.specialization || 'Работник'}</Text>
                <View style={[
                  styles.shiftIndicatorLarge,
                  { backgroundColor: selectedWorker.isOnShift ? COLORS.success : COLORS.border }
                ]}>
                  <Text style={styles.shiftIndicatorTextLarge}>
                    {selectedWorker.isOnShift ? 'НА СМЕНЕ' : 'НЕ НА СМЕНЕ'}
                  </Text>
                </View>
              </View>

              {/* Текущая смена */}
              {selectedWorker.isOnShift && selectedWorker.activeShift && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Текущая смена</Text>
                  <Text style={styles.detailSectionText}>
                    Начало: {formatDateTime(selectedWorker.activeShift.startTime)}
                  </Text>
                </View>
              )}

              {/* Последняя смена */}
              {!selectedWorker.isOnShift && selectedWorker.lastShift && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Последняя смена</Text>
                  <Text style={styles.detailSectionText}>
                    С {formatDateTime(selectedWorker.lastShift.startTime)} до {formatDateTime(selectedWorker.lastShift.endTime)}
                  </Text>
                </View>
              )}

              {/* Статистика */}
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Статистика</Text>
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{selectedWorker.stats?.totalTasks || 0}</Text>
                    <Text style={styles.statLabel}>Всего задач</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{selectedWorker.stats?.confirmedTasks || 0}</Text>
                    <Text style={styles.statLabel}>Выполнено</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{selectedWorker.stats?.inProgressTasks || 0}</Text>
                    <Text style={styles.statLabel}>В работе</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{selectedWorker.stats?.shiftsThisMonth || 0}</Text>
                    <Text style={styles.statLabel}>Смен/мес</Text>
                  </View>
                </View>
              </View>

              {/* Текущие задачи */}
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>
                  Текущие задачи ({selectedWorker.currentTasks?.length || 0})
                </Text>
                {selectedWorker.currentTasks?.length > 0 ? (
                  selectedWorker.currentTasks.map((task) => (
                    <View key={task.id} style={styles.taskItem}>
                      <View style={styles.taskItemHeader}>
                        <Text style={styles.taskItemTitle}>{task.title}</Text>
                        <View style={[styles.statusBadgeSmall, { backgroundColor: getStatusColor(task.status) }]}>
                          <Text style={styles.statusTextSmall}>{getStatusText(task.status)}</Text>
                        </View>
                      </View>
                      {task.description && (
                        <Text style={styles.taskItemDesc}>{task.description}</Text>
                      )}
                      <Text style={styles.taskItemDate}>
                        Создана: {formatDateTime(task.createdAt)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noDataText}>Нет активных задач</Text>
                )}
              </View>

              {/* Выполненные задачи с отчетами */}
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>
                  Выполненные задачи ({selectedWorker.completedTasks?.length || 0})
                </Text>
                {selectedWorker.completedTasks?.length > 0 ? (
                  selectedWorker.completedTasks.map((task) => (
                    <View key={task.id} style={styles.completedTaskItem}>
                      <Text style={styles.completedTaskTitle}>{task.title}</Text>
                      <Text style={styles.completedTaskDate}>
                        Выполнена: {formatDateTime(task.completedAt)}
                      </Text>
                      {task.workReport && (
                        <View style={styles.reportBox}>
                          <Text style={styles.reportBoxLabel}>Отчет:</Text>
                          <Text style={styles.reportBoxText}>{task.workReport}</Text>
                        </View>
                      )}
                      {task.spareParts && (
                        <View style={styles.reportBox}>
                          <Text style={styles.reportBoxLabel}>Запчасти:</Text>
                          <Text style={styles.reportBoxText}>{task.spareParts}</Text>
                        </View>
                      )}
                      {task.problemsComments && (
                        <View style={styles.reportBox}>
                          <Text style={styles.reportBoxLabel}>Комментарии:</Text>
                          <Text style={styles.reportBoxText}>{task.problemsComments}</Text>
                        </View>
                      )}
                    </View>
                  ))
                ) : (
                  <Text style={styles.noDataText}>Нет выполненных задач</Text>
                )}
              </View>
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
    padding: 15,
    paddingTop: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textLight,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.secondary,
  },
  logoutButton: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  logoutText: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    padding: 15,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    margin: 15,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  addButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
    fontSize: 16,
  },
  listContent: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  userCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  userRole: {
    fontSize: 14,
    color: COLORS.primary,
    marginTop: 2,
  },
  userPhone: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  userActions: {
    flexDirection: 'row',
  },
  editButton: {
    padding: 10,
  },
  editButtonText: {
    fontSize: 20,
  },
  deleteButton: {
    padding: 10,
  },
  deleteButtonText: {
    fontSize: 20,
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
  reportContainer: {
    padding: 20,
  },
  reportTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 15,
  },
  reportText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 10,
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
    color: COLORS.textPrimary,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  roleLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  roleSelector: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  roleOption: {
    flex: 1,
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    marginRight: 8,
    alignItems: 'center',
  },
  roleOptionSelected: {
    backgroundColor: COLORS.secondary,
  },
  roleOptionText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  roleOptionTextSelected: {
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  selectLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  mechanicsList: {
    maxHeight: 150,
    marginBottom: 20,
  },
  mechanicItem: {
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
  },
  mechanicNameSelected: {
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  mechanicSpecialization: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  specializationList: {
    maxHeight: 150,
    marginBottom: 15,
  },
  specializationItem: {
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    marginBottom: 6,
  },
  specializationItemSelected: {
    backgroundColor: COLORS.secondary,
  },
  specializationText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  specializationTextSelected: {
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 10,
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
  saveButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
  },
  closeButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  closeButtonText: {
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
  // Стили для статистики
  summaryContainer: {
    padding: 15,
    backgroundColor: COLORS.cardBackground,
    margin: 15,
    borderRadius: 10,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  summaryCard: {
    width: '48%',
    backgroundColor: COLORS.background,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  summaryNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  workerStatCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  workerStatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  workerStatInfo: {
    flex: 1,
  },
  workerStatName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  workerStatSpec: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  shiftIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  shiftIndicatorText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: COLORS.textLight,
  },
  workerStatShift: {
    fontSize: 12,
    color: COLORS.success,
    marginBottom: 10,
  },
  workerStatTasks: {
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  currentTaskLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  currentTaskText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  noTaskText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  workerStatNumbers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  workerStatNum: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  exportButton: {
    backgroundColor: COLORS.primary,
    margin: 15,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  exportButtonText: {
    color: COLORS.textLight,
    fontWeight: 'bold',
    fontSize: 16,
  },
  // Модал деталей работника
  fullModalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  fullModalHeader: {
    backgroundColor: COLORS.primary,
    padding: 15,
    paddingTop: 50,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButtonText: {
    color: COLORS.textLight,
    fontSize: 16,
    marginRight: 15,
  },
  fullModalTitle: {
    color: COLORS.textLight,
    fontSize: 18,
    fontWeight: 'bold',
  },
  fullModalContent: {
    flex: 1,
    padding: 15,
  },
  workerDetailHeader: {
    backgroundColor: COLORS.cardBackground,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  workerDetailName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  workerDetailSpec: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  shiftIndicatorLarge: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 15,
  },
  shiftIndicatorTextLarge: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.textLight,
  },
  detailSection: {
    backgroundColor: COLORS.cardBackground,
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  detailSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  detailSectionText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    backgroundColor: COLORS.background,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  taskItem: {
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  taskItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flex: 1,
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusTextSmall: {
    fontSize: 10,
    fontWeight: 'bold',
    color: COLORS.textLight,
  },
  taskItemDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  taskItemDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  completedTaskItem: {
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.success,
  },
  completedTaskTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  completedTaskDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  reportBox: {
    backgroundColor: COLORS.cardBackground,
    padding: 10,
    borderRadius: 6,
    marginTop: 8,
  },
  reportBoxLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    marginBottom: 3,
  },
  reportBoxText: {
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  noDataText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
});

export default AdminScreen;
