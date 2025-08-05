import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { TaskCategory, ImportanceLevel, TaskTimeframe, DEFAULT_CATEGORIES, IMPORTANCE_LEVELS } from '@/types';

interface AddTaskModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (
    title: string,
    description: string,
    category: TaskCategory,
    importance: ImportanceLevel,
    timeframe?: TaskTimeframe,
    deadline?: string
  ) => void;
  timeframe?: TaskTimeframe;
  isOneTime?: boolean;
}

export default function AddTaskModal({
  visible,
  onClose,
  onAdd,
  timeframe,
  isOneTime = false,
}: AddTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory>(DEFAULT_CATEGORIES[0]);
  const [selectedImportance, setSelectedImportance] = useState<ImportanceLevel>('medium');
  const [deadline, setDeadline] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setSelectedCategory(DEFAULT_CATEGORIES[0]);
    setSelectedImportance('medium');
    setDeadline(new Date());
  };

  const handleAdd = () => {
    if (!title.trim()) return;

    if (isOneTime) {
      onAdd(title, description, selectedCategory, selectedImportance, undefined, deadline.toISOString());
    } else {
      onAdd(title, description, selectedCategory, selectedImportance, timeframe);
    }
    
    resetForm();
    onClose();
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose}>
            <MaterialIcons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isOneTime ? 'Add One-Time Task' : `Add ${timeframe?.charAt(0).toUpperCase()}${timeframe?.slice(1)} Task`}
          </Text>
          <TouchableOpacity onPress={handleAdd} disabled={!title.trim()}>
            <Text style={[
              styles.addButton, 
              !title.trim() && styles.addButtonDisabled
            ]}>
              Add
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Task Title */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Task Title *</Text>
            <TextInput
              style={styles.textInput}
              value={title}
              onChangeText={setTitle}
              placeholder="Enter task title..."
              placeholderTextColor="#999"
            />
          </View>

          {/* Task Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <TextInput
              style={[styles.textInput, styles.descriptionInput]}
              value={description}
              onChangeText={setDescription}
              placeholder="Add a description..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.categoryGrid}>
                {DEFAULT_CATEGORIES.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryItem,
                      selectedCategory.id === category.id && styles.selectedCategory,
                      { borderColor: category.color }
                    ]}
                    onPress={() => setSelectedCategory(category)}
                  >
                    <View style={[styles.categoryIcon, { backgroundColor: category.color }]}>
                      <MaterialIcons name={category.icon as any} size={24} color="#fff" />
                    </View>
                    <Text style={styles.categoryName}>{category.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Importance Level */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Importance Level</Text>
            <View style={styles.importanceGrid}>
              {IMPORTANCE_LEVELS.map(({ level, label, color }) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.importanceItem,
                    selectedImportance === level && styles.selectedImportance,
                    { borderColor: color }
                  ]}
                  onPress={() => setSelectedImportance(level)}
                >
                  <View style={[styles.importanceDot, { backgroundColor: color }]} />
                  <Text style={styles.importanceLabel}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Deadline for One-Time Tasks */}
          {isOneTime && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Deadline</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <MaterialIcons name="calendar-today" size={20} color="#4ECDC4" />
                <Text style={styles.dateButtonText}>{formatDate(deadline)}</Text>
                <MaterialIcons name="keyboard-arrow-right" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          )}

          {/* Timeframe Info for Recurring Tasks */}
          {!isOneTime && timeframe && (
            <View style={styles.infoSection}>
              <View style={styles.infoCard}>
                <MaterialIcons 
                  name={
                    timeframe === 'daily' ? 'today' : 
                    timeframe === 'weekly' ? 'date-range' : 
                    'calendar-month'
                  } 
                  size={24} 
                  color="#4ECDC4" 
                />
                <View style={styles.infoText}>
                  <Text style={styles.infoTitle}>
                    {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)} Task
                  </Text>
                  <Text style={styles.infoDescription}>
                    {timeframe === 'daily' ? 'Complete this task every day to build a streak' :
                     timeframe === 'weekly' ? 'Complete this task once a week to maintain progress' :
                     'Complete this task once a month for long-term goals'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Date Picker Modal */}
        {showDatePicker && (
          <DateTimePicker
            value={deadline}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, selectedDate) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                setDeadline(selectedDate);
              }
            }}
            minimumDate={new Date()}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
  },
  addButtonDisabled: {
    color: '#999',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  descriptionInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  categoryGrid: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 20,
  },
  categoryItem: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 80,
  },
  selectedCategory: {
    borderWidth: 2,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  importanceGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  importanceItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: '45%',
  },
  selectedImportance: {
    borderWidth: 2,
  },
  importanceDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  importanceLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  dateButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  infoSection: {
    marginTop: 24,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F4FD',
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  infoDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});