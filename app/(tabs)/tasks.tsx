import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { OneTimeTask, TaskCategory, ImportanceLevel } from '@/types';
import { TaskService } from '@/services/taskService';
import TaskCard from '@/components/TaskCard';
import AddTaskModal from '@/components/AddTaskModal';

export default function OneTimeTasksScreen() {
  const [tasks, setTasks] = useState<OneTimeTask[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const loadedTasks = await TaskService.getOneTimeTasks();
      setTasks(loadedTasks.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()));
    } catch (error) {
      console.error('Error loading one-time tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async (
    title: string, 
    description: string, 
    category: TaskCategory,
    importance: ImportanceLevel,
    timeframe?: any,
    deadline?: string
  ) => {
    if (!deadline) return;
    
    try {
      const newTask = await TaskService.createOneTimeTask(
        title, 
        description, 
        category, 
        importance, 
        deadline
      );
      setTasks(prev => [...prev, newTask].sort((a, b) => 
        new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      ));
    } catch (error) {
      console.error('Error creating one-time task:', error);
    }
  };

  const handleCompleteTask = async (taskId: string, rating: number) => {
    try {
      const updatedTask = await TaskService.completeOneTimeTask(taskId, rating);
      if (updatedTask) {
        setTasks(prev => prev.map(task => 
          task.id === taskId ? updatedTask : task
        ));
        
        if (Platform.OS === 'web') {
          setAlertConfig({
            visible: true,
            title: '🎉 Task Completed!',
            message: `Excellent work! You rated this task ${rating} stars. Keep up the momentum!`,
          });
        } else {
          Alert.alert(
            '🎉 Task Completed!',
            `Excellent work! You rated this task ${rating} stars. Keep up the momentum!`
          );
        }
      }
    } catch (error) {
      console.error('Error completing one-time task:', error);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await TaskService.deleteOneTimeTask(taskId);
      setTasks(prev => prev.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Error deleting one-time task:', error);
    }
  };

  const getFilteredTasks = () => {
    switch (filter) {
      case 'pending':
        return tasks.filter(task => !task.isCompleted);
      case 'completed':
        return tasks.filter(task => task.isCompleted);
      default:
        return tasks;
    }
  };

  const getTaskStats = () => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.isCompleted).length;
    const pendingTasks = totalTasks - completedTasks;
    const overdueTasks = tasks.filter(t => 
      !t.isCompleted && new Date(t.deadline) < new Date()
    ).length;

    return { totalTasks, completedTasks, pendingTasks, overdueTasks };
  };

  const stats = getTaskStats();

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    onOk?: () => void;
  }>({ visible: false, title: '', message: '' });

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <MaterialIcons name="assignment" size={64} color="#E0E0E0" />
      <Text style={styles.emptyTitle}>No Tasks Yet</Text>
      <Text style={styles.emptySubtitle}>
        Add one-time tasks with specific deadlines to stay organized!
      </Text>
      <TouchableOpacity
        style={styles.emptyButton}
        onPress={() => setShowAddModal(true)}
      >
        <MaterialIcons name="add" size={24} color="#fff" />
        <Text style={styles.emptyButtonText}>Add Task</Text>
      </TouchableOpacity>
    </View>
  );

  const renderFilterButtons = () => (
    <View style={styles.filterContainer}>
      {[
        { key: 'all', label: 'All', count: stats.totalTasks },
        { key: 'pending', label: 'Pending', count: stats.pendingTasks },
        { key: 'completed', label: 'Done', count: stats.completedTasks },
      ].map(({ key, label, count }) => (
        <TouchableOpacity
          key={key}
          style={[
            styles.filterButton,
            filter === key && styles.activeFilterButton
          ]}
          onPress={() => setFilter(key as any)}
        >
          <Text style={[
            styles.filterButtonText,
            filter === key && styles.activeFilterButtonText
          ]}>
            {label} ({count})
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient
        colors={['#a8edea', '#fed6e3']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>One-Time Tasks</Text>
            <Text style={styles.headerSubtitle}>Deadline-based tasks</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddModal(true)}
          >
            <MaterialIcons name="add" size={28} color="#a8edea" />
          </TouchableOpacity>
        </View>

        {tasks.length > 0 && (
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.pendingTasks}</Text>
              <Text style={styles.statLabel}>⏳ Pending</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.completedTasks}</Text>
              <Text style={styles.statLabel}>✅ Completed</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[
                styles.statNumber, 
                stats.overdueTasks > 0 && { color: '#FF6B6B' }
              ]}>
                {stats.overdueTasks}
              </Text>
              <Text style={styles.statLabel}>⚠️ Overdue</Text>
            </View>
          </View>
        )}
      </LinearGradient>

      <View style={styles.content}>
        {tasks.length > 0 && renderFilterButtons()}
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading your tasks...</Text>
          </View>
        ) : getFilteredTasks().length === 0 ? (
          tasks.length === 0 ? renderEmptyState() : (
            <View style={styles.emptyFilterContainer}>
              <Text style={styles.emptyFilterText}>No {filter} tasks found</Text>
            </View>
          )
        ) : (
          <FlatList
            data={getFilteredTasks()}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TaskCard
                task={item}
                onComplete={handleCompleteTask}
                onDelete={handleDeleteTask}
                isOneTime
              />
            )}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <AddTaskModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddTask}
        isOneTime
      />

      {/* Web Alert Modal */}
      {Platform.OS === 'web' && (
        <Modal visible={alertConfig.visible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>{alertConfig.title}</Text>
              <Text style={styles.alertMessage}>{alertConfig.message}</Text>
              <TouchableOpacity
                style={styles.alertButton}
                onPress={() => {
                  alertConfig.onOk?.();
                  setAlertConfig(prev => ({ ...prev, visible: false }));
                }}
              >
                <Text style={styles.alertButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E8F4FD',
    opacity: 0.9,
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#fff',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    paddingVertical: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: '#E8F4FD',
    opacity: 0.9,
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#E8F0FE',
    alignItems: 'center',
  },
  activeFilterButton: {
    backgroundColor: '#667eea',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeFilterButtonText: {
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  emptyButton: {
    backgroundColor: '#a8edea',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
    gap: 8,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyFilterContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyFilterText: {
    fontSize: 18,
    color: '#666',
  },
  listContainer: {
    paddingVertical: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    minWidth: 280,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  alertMessage: {
    fontSize: 16,
    marginBottom: 20,
  },
  alertButton: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 4,
    alignItems: 'center',
  },
  alertButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});