import AsyncStorage from '@react-native-async-storage/async-storage';
import { Task, OneTimeTask, TaskCategory, ImportanceLevel, TaskTimeframe } from '@/types';

const TASKS_STORAGE_KEY = 'tasks';
const ONE_TIME_TASKS_STORAGE_KEY = 'oneTimeTasks';

export class TaskService {
  // Generate unique ID
  private static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Get current date string
  private static getCurrentDate(): string {
    return new Date().toISOString();
  }

  // Check if task should reset streak based on timeframe
  private static shouldResetStreak(task: Task): boolean {
    if (!task.lastCompleted) return false;
    
    const lastCompleted = new Date(task.lastCompleted);
    const now = new Date();
    
    switch (task.timeframe) {
      case 'daily':
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        return lastCompleted.toDateString() !== now.toDateString() && 
               lastCompleted.toDateString() !== yesterday.toDateString();
      
      case 'weekly':
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        return lastCompleted < weekAgo;
      
      case 'monthly':
        const monthAgo = new Date(now);
        monthAgo.setMonth(now.getMonth() - 1);
        return lastCompleted < monthAgo;
      
      default:
        return false;
    }
  }

  // Load tasks from storage
  static async getTasks(timeframe?: TaskTimeframe): Promise<Task[]> {
    try {
      const stored = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
      const tasks: Task[] = stored ? JSON.parse(stored) : [];
      
      // Update streaks based on timeframe rules
      const updatedTasks = tasks.map(task => {
        if (this.shouldResetStreak(task)) {
          return { ...task, streak: 0 };
        }
        return task;
      });
      
      // Save updated tasks back to storage
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(updatedTasks));
      
      // Filter by timeframe if provided
      return timeframe ? updatedTasks.filter(task => task.timeframe === timeframe) : updatedTasks;
    } catch (error) {
      console.error('Error loading tasks:', error);
      return [];
    }
  }

  // Create new recurring task
  static async createTask(
    title: string,
    description: string,
    category: TaskCategory,
    importance: ImportanceLevel,
    timeframe: TaskTimeframe
  ): Promise<Task> {
    try {
      const newTask: Task = {
        id: this.generateId(),
        title,
        description,
        category,
        importance,
        timeframe,
        streak: 0,
        completionCount: 0,
        totalRating: 0,
        createdAt: this.getCurrentDate(),
      };

      const tasks = await this.getTasks();
      const updatedTasks = [...tasks, newTask];
      
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(updatedTasks));
      return newTask;
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    }
  }

  // Complete a recurring task
  static async completeTask(taskId: string, rating: number): Promise<Task | null> {
    try {
      const tasks = await this.getTasks();
      const taskIndex = tasks.findIndex(task => task.id === taskId);
      
      if (taskIndex === -1) return null;
      
      const task = tasks[taskIndex];
      const now = this.getCurrentDate();
      
      // Check if task was already completed today/this period
      if (task.lastCompleted) {
        const lastCompleted = new Date(task.lastCompleted);
        const today = new Date();
        
        const alreadyCompletedThisPeriod = (() => {
          switch (task.timeframe) {
            case 'daily':
              return lastCompleted.toDateString() === today.toDateString();
            case 'weekly':
              const weekStart = new Date(today);
              weekStart.setDate(today.getDate() - today.getDay());
              return lastCompleted >= weekStart;
            case 'monthly':
              return lastCompleted.getMonth() === today.getMonth() && 
                     lastCompleted.getFullYear() === today.getFullYear();
            default:
              return false;
          }
        })();
        
        if (alreadyCompletedThisPeriod) {
          throw new Error(`Task already completed this ${task.timeframe.slice(0, -2)}`);
        }
      }
      
      // Update task with completion data
      const updatedTask: Task = {
        ...task,
        streak: task.streak + 1,
        completionCount: task.completionCount + 1,
        totalRating: task.totalRating + rating,
        lastCompleted: now,
      };
      
      tasks[taskIndex] = updatedTask;
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
      
      return updatedTask;
    } catch (error) {
      console.error('Error completing task:', error);
      throw error;
    }
  }

  // Delete a recurring task
  static async deleteTask(taskId: string): Promise<void> {
    try {
      const tasks = await this.getTasks();
      const filteredTasks = tasks.filter(task => task.id !== taskId);
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(filteredTasks));
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  }

  // Load one-time tasks
  static async getOneTimeTasks(): Promise<OneTimeTask[]> {
    try {
      const stored = await AsyncStorage.getItem(ONE_TIME_TASKS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading one-time tasks:', error);
      return [];
    }
  }

  // Create new one-time task
  static async createOneTimeTask(
    title: string,
    description: string,
    category: TaskCategory,
    importance: ImportanceLevel,
    deadline: string
  ): Promise<OneTimeTask> {
    try {
      const newTask: OneTimeTask = {
        id: this.generateId(),
        title,
        description,
        category,
        importance,
        deadline,
        isCompleted: false,
        createdAt: this.getCurrentDate(),
      };

      const tasks = await this.getOneTimeTasks();
      const updatedTasks = [...tasks, newTask];
      
      await AsyncStorage.setItem(ONE_TIME_TASKS_STORAGE_KEY, JSON.stringify(updatedTasks));
      return newTask;
    } catch (error) {
      console.error('Error creating one-time task:', error);
      throw error;
    }
  }

  // Complete a one-time task
  static async completeOneTimeTask(taskId: string, rating: number): Promise<OneTimeTask | null> {
    try {
      const tasks = await this.getOneTimeTasks();
      const taskIndex = tasks.findIndex(task => task.id === taskId);
      
      if (taskIndex === -1) return null;
      
      const updatedTask: OneTimeTask = {
        ...tasks[taskIndex],
        isCompleted: true,
        rating,
        completedAt: this.getCurrentDate(),
      };
      
      tasks[taskIndex] = updatedTask;
      await AsyncStorage.setItem(ONE_TIME_TASKS_STORAGE_KEY, JSON.stringify(tasks));
      
      return updatedTask;
    } catch (error) {
      console.error('Error completing one-time task:', error);
      throw error;
    }
  }

  // Delete a one-time task
  static async deleteOneTimeTask(taskId: string): Promise<void> {
    try {
      const tasks = await this.getOneTimeTasks();
      const filteredTasks = tasks.filter(task => task.id !== taskId);
      await AsyncStorage.setItem(ONE_TIME_TASKS_STORAGE_KEY, JSON.stringify(filteredTasks));
    } catch (error) {
      console.error('Error deleting one-time task:', error);
      throw error;
    }
  }
}