import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Modal,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Task, OneTimeTask, IMPORTANCE_LEVELS } from '@/types';

interface TaskCardProps {
  task: Task | OneTimeTask;
  onComplete: (taskId: string, rating: number) => void;
  onDelete: (taskId: string) => void;
  isOneTime?: boolean;
}

export default function TaskCard({ task, onComplete, onDelete, isOneTime = false }: TaskCardProps) {
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedRating, setSelectedRating] = useState(5);

  const getImportanceColor = (importance: string) => {
    const level = IMPORTANCE_LEVELS.find(l => l.level === importance);
    return level?.color || '#95A5A6';
  };

  const isOverdue = (deadline: string) => {
    return new Date(deadline) < new Date();
  };

  const formatDeadline = (deadline: string) => {
    const date = new Date(deadline);
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    return `${diffDays} days left`;
  };

  const canCompleteToday = () => {
    if (isOneTime) {
      return !(task as OneTimeTask).isCompleted;
    }
    
    const recurringTask = task as Task;
    if (!recurringTask.lastCompleted) return true;
    
    const lastCompleted = new Date(recurringTask.lastCompleted);
    const today = new Date();
    
    switch (recurringTask.timeframe) {
      case 'daily':
        return lastCompleted.toDateString() !== today.toDateString();
      case 'weekly':
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        return lastCompleted < weekStart;
      case 'monthly':
        return lastCompleted.getMonth() !== today.getMonth() || 
               lastCompleted.getFullYear() !== today.getFullYear();
      default:
        return true;
    }
  };

  const handleComplete = () => {
    if (!canCompleteToday()) {
      const timeframe = isOneTime ? 'task' : (task as Task).timeframe.slice(0, -2);
      
      if (Platform.OS === 'web') {
        // Web modal alert would go here if needed
        return;
      } else {
        Alert.alert(
          'Already Completed',
          `You've already completed this ${timeframe}!`
        );
        return;
      }
    }
    
    setShowRatingModal(true);
  };

  const handleRatingSubmit = () => {
    onComplete(task.id, selectedRating);
    setShowRatingModal(false);
    setSelectedRating(5);
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      // For web, directly delete (could add confirmation modal)
      onDelete(task.id);
    } else {
      Alert.alert(
        'Delete Task',
        'Are you sure you want to delete this task?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => onDelete(task.id) },
        ]
      );
    }
  };

  const renderStreakInfo = () => {
    if (isOneTime) {
      const oneTimeTask = task as OneTimeTask;
      const isTaskOverdue = isOverdue(oneTimeTask.deadline);
      
      return (
        <View style={styles.streakContainer}>
          <View style={[
            styles.deadlineContainer,
            isTaskOverdue && styles.overdueContainer
          ]}>
            <MaterialIcons 
              name="schedule" 
              size={16} 
              color={isTaskOverdue ? '#E74C3C' : '#666'} 
            />
            <Text style={[
              styles.deadlineText,
              isTaskOverdue && styles.overdueText
            ]}>
              {formatDeadline(oneTimeTask.deadline)}
            </Text>
          </View>
          {oneTimeTask.isCompleted && oneTimeTask.rating && (
            <View style={styles.ratingContainer}>
              <MaterialIcons name="star" size={16} color="#FFD700" />
              <Text style={styles.ratingText}>{oneTimeTask.rating}/5</Text>
            </View>
          )}
        </View>
      );
    }

    const recurringTask = task as Task;
    return (
      <View style={styles.streakContainer}>
        <View style={styles.streakItem}>
          <Text style={styles.streakNumber}>{recurringTask.streak}</Text>
          <Text style={styles.streakLabel}>🔥 Streak</Text>
        </View>
        <View style={styles.streakItem}>
          <Text style={styles.streakNumber}>{recurringTask.completionCount}</Text>
          <Text style={styles.streakLabel}>✅ Total</Text>
        </View>
        {recurringTask.completionCount > 0 && (
          <View style={styles.streakItem}>
            <Text style={styles.streakNumber}>
              {(recurringTask.totalRating / recurringTask.completionCount).toFixed(1)}
            </Text>
            <Text style={styles.streakLabel}>⭐ Avg</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.categoryIcon, { backgroundColor: task.category.color }]}>
          <MaterialIcons name={task.category.icon as any} size={20} color="#fff" />
        </View>
        
        <View style={styles.taskInfo}>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={styles.description}>{task.description}</Text>
          <View style={styles.metaInfo}>
            <View style={[
              styles.importanceBadge, 
              { backgroundColor: getImportanceColor(task.importance) }
            ]}>
              <Text style={styles.importanceText}>
                {task.importance.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.category}>{task.category.name}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDelete}
        >
          <MaterialIcons name="delete-outline" size={24} color="#E74C3C" />
        </TouchableOpacity>
      </View>

      {renderStreakInfo()}

      <TouchableOpacity
        style={[
          styles.completeButton,
          !canCompleteToday() && styles.completedButton,
        ]}
        onPress={handleComplete}
        disabled={!canCompleteToday()}
      >
        <MaterialIcons 
          name={canCompleteToday() ? "check-circle" : "check-circle"} 
          size={20} 
          color="#fff" 
        />
        <Text style={styles.completeButtonText}>
          {canCompleteToday() 
            ? (isOneTime ? 'Complete Task' : `Complete ${(task as Task).timeframe?.slice(0, -2) || 'task'}`)
            : (isOneTime ? 'Completed' : 'Already Done')
          }
        </Text>
      </TouchableOpacity>

      {/* Rating Modal */}
      <Modal visible={showRatingModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Rate Your Performance</Text>
            <Text style={styles.modalSubtitle}>How well did you complete this task?</Text>
            
            <View style={styles.ratingContainer}>
              {[1, 2, 3, 4, 5].map((rating) => (
                <TouchableOpacity
                  key={rating}
                  style={styles.starButton}
                  onPress={() => setSelectedRating(rating)}
                >
                  <MaterialIcons
                    name={rating <= selectedRating ? "star" : "star-border"}
                    size={32}
                    color={rating <= selectedRating ? "#FFD700" : "#DDD"}
                  />
                </TouchableOpacity>
              ))}
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowRatingModal(false);
                  setSelectedRating(5);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleRatingSubmit}
              >
                <Text style={styles.submitButtonText}>Complete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  taskInfo: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  importanceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  importanceText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
  },
  category: {
    fontSize: 12,
    color: '#666',
  },
  deleteButton: {
    padding: 4,
  },
  streakContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    marginBottom: 12,
  },
  streakItem: {
    alignItems: 'center',
  },
  streakNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  streakLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  deadlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  overdueContainer: {
    backgroundColor: '#FFE5E5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  deadlineText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  overdueText: {
    color: '#E74C3C',
    fontWeight: '600',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  completeButton: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  completedButton: {
    backgroundColor: '#95A5A6',
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    minWidth: 300,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  starButton: {
    padding: 4,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#4ECDC4',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});