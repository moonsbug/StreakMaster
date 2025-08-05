import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { TaskService } from '@/services/taskService';
import { Task, OneTimeTask, DEFAULT_CATEGORIES } from '@/types';

export default function AccountScreen() {
  const [recurringTasks, setRecurringTasks] = useState<Task[]>([]);
  const [oneTimeTasks, setOneTimeTasks] = useState<OneTimeTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      const [recurring, oneTime] = await Promise.all([
        TaskService.getTasks(),
        TaskService.getOneTimeTasks()
      ]);
      setRecurringTasks(recurring);
      setOneTimeTasks(oneTime);
    } catch (error) {
      console.error('Error loading account data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const totalRecurringCompleted = recurringTasks.reduce((sum, task) => sum + task.completionCount, 0);
    const totalOneTimeCompleted = oneTimeTasks.filter(task => task.isCompleted).length;
    const totalTasksCompleted = totalRecurringCompleted + totalOneTimeCompleted;
    
    const totalStreakDays = recurringTasks.reduce((sum, task) => sum + task.streak, 0);
    
    const totalRatings = recurringTasks.reduce((sum, task) => sum + task.totalRating, 0);
    const totalRatingCount = recurringTasks.reduce((sum, task) => sum + task.completionCount, 0);
    const oneTimeRatings = oneTimeTasks.filter(task => task.rating).reduce((sum, task) => sum + (task.rating || 0), 0);
    const oneTimeRatingCount = oneTimeTasks.filter(task => task.rating).length;
    
    const overallAvgRating = (totalRatingCount + oneTimeRatingCount) > 0 
      ? (totalRatings + oneTimeRatings) / (totalRatingCount + oneTimeRatingCount) 
      : 0;

    // Category breakdown
    const categoryStats = DEFAULT_CATEGORIES.map(category => {
      const categoryRecurring = recurringTasks.filter(task => task.category.id === category.id);
      const categoryOneTime = oneTimeTasks.filter(task => task.category.id === category.id);
      
      const completedRecurring = categoryRecurring.reduce((sum, task) => sum + task.completionCount, 0);
      const completedOneTime = categoryOneTime.filter(task => task.isCompleted).length;
      const totalCompleted = completedRecurring + completedOneTime;
      
      const totalCategoryRatings = categoryRecurring.reduce((sum, task) => sum + task.totalRating, 0);
      const totalCategoryCount = categoryRecurring.reduce((sum, task) => sum + task.completionCount, 0);
      const oneTimeCategoryRatings = categoryOneTime.filter(task => task.rating).reduce((sum, task) => sum + (task.rating || 0), 0);
      const oneTimeCategoryCount = categoryOneTime.filter(task => task.rating).length;
      
      const avgRating = (totalCategoryCount + oneTimeCategoryCount) > 0 
        ? (totalCategoryRatings + oneTimeCategoryRatings) / (totalCategoryCount + oneTimeCategoryCount) 
        : 0;
      
      const streakSum = categoryRecurring.reduce((sum, task) => sum + task.streak, 0);
      
      return {
        category,
        completedTasks: totalCompleted,
        averageRating: avgRating,
        totalStreak: streakSum,
      };
    }).filter(stat => stat.completedTasks > 0);

    return {
      totalTasksCompleted,
      totalStreakDays,
      averageRating: overallAvgRating,
      categoryStats,
      totalActiveTasks: recurringTasks.length + oneTimeTasks.filter(t => !t.isCompleted).length,
    };
  };

  const calculatePersonalityTraits = (stats: any) => {
    const traits = [];
    
    // Consistency trait
    const avgStreakPerTask = recurringTasks.length > 0 ? stats.totalStreakDays / recurringTasks.length : 0;
    if (avgStreakPerTask >= 7) {
      traits.push({
        name: 'Highly Consistent',
        description: 'You excel at maintaining long streaks',
        score: Math.min(100, Math.round(avgStreakPerTask * 5)),
        icon: 'trending-up',
        color: '#4CAF50'
      });
    }
    
    // Quality trait
    if (stats.averageRating >= 4.0) {
      traits.push({
        name: 'High Performer',
        description: 'You consistently deliver excellent results',
        score: Math.round(stats.averageRating * 20),
        icon: 'star',
        color: '#FFD700'
      });
    }
    
    // Category specialization
    if (stats.categoryStats.length > 0) {
      const topCategory = stats.categoryStats.sort((a, b) => b.completedTasks - a.completedTasks)[0];
      traits.push({
        name: `${topCategory.category.name} Specialist`,
        description: `You are most active in ${topCategory.category.name.toLowerCase()} tasks`,
        score: Math.min(100, topCategory.completedTasks * 10),
        icon: topCategory.category.icon,
        color: topCategory.category.color
      });
    }
    
    // Productivity trait
    if (stats.totalTasksCompleted >= 50) {
      traits.push({
        name: 'Highly Productive',
        description: 'You complete tasks at an impressive rate',
        score: Math.min(100, Math.round(stats.totalTasksCompleted / 2)),
        icon: 'speed',
        color: '#9C27B0'
      });
    }

    return traits;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading your progress...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const stats = calculateStats();
  const personalityTraits = calculatePersonalityTraits(stats);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.profileSection}>
            <View style={styles.avatarContainer}>
              <MaterialIcons name="person" size={40} color="#fff" />
            </View>
            <View>
              <Text style={styles.welcomeText}>Welcome back!</Text>
              <TouchableOpacity style={styles.loginPrompt}>
                <MaterialIcons name="login" size={16} color="#E8F4FD" />
                <Text style={styles.loginText}>Connect Google Account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalTasksCompleted}</Text>
            <Text style={styles.statLabel}>✅ Completed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalStreakDays}</Text>
            <Text style={styles.statLabel}>🔥 Total Streak</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.averageRating.toFixed(1)}</Text>
            <Text style={styles.statLabel}>⭐ Avg Rating</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalActiveTasks}</Text>
            <Text style={styles.statLabel}>📝 Active</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Personality Traits */}
        {personalityTraits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Personality Profile</Text>
            <Text style={styles.sectionSubtitle}>Based on your task completion patterns</Text>
            
            {personalityTraits.map((trait, index) => (
              <View key={index} style={styles.traitCard}>
                <View style={styles.traitHeader}>
                  <View style={[styles.traitIcon, { backgroundColor: trait.color }]}>
                    <MaterialIcons name={trait.icon as any} size={24} color="#fff" />
                  </View>
                  <View style={styles.traitInfo}>
                    <Text style={styles.traitName}>{trait.name}</Text>
                    <Text style={styles.traitDescription}>{trait.description}</Text>
                  </View>
                  <View style={styles.traitScore}>
                    <Text style={styles.traitScoreText}>{trait.score}%</Text>
                  </View>
                </View>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { width: `${trait.score}%`, backgroundColor: trait.color }
                    ]} 
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Category Performance */}
        {stats.categoryStats.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Category Performance</Text>
            <Text style={styles.sectionSubtitle}>Your performance across different task categories</Text>
            
            {stats.categoryStats.map((categoryStat, index) => (
              <View key={index} style={styles.categoryCard}>
                <View style={styles.categoryHeader}>
                  <View style={[styles.categoryIcon, { backgroundColor: categoryStat.category.color }]}>
                    <MaterialIcons 
                      name={categoryStat.category.icon as any} 
                      size={24} 
                      color="#fff" 
                    />
                  </View>
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryName}>{categoryStat.category.name}</Text>
                    <Text style={styles.categorySubtext}>
                      {categoryStat.completedTasks} tasks completed
                    </Text>
                  </View>
                </View>
                
                <View style={styles.categoryMetrics}>
                  <View style={styles.metric}>
                    <Text style={styles.metricValue}>{categoryStat.averageRating.toFixed(1)}</Text>
                    <Text style={styles.metricLabel}>Avg Rating</Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricValue}>{categoryStat.totalStreak}</Text>
                    <Text style={styles.metricLabel}>Total Streak</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Account Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          
          <TouchableOpacity style={styles.actionButton}>
            <MaterialIcons name="google" size={24} color="#4285F4" />
            <Text style={styles.actionButtonText}>Connect Google Account</Text>
            <MaterialIcons name="chevron-right" size={24} color="#999" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton}>
            <MaterialIcons name="settings" size={24} color="#666" />
            <Text style={styles.actionButtonText}>Settings</Text>
            <MaterialIcons name="chevron-right" size={24} color="#999" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton}>
            <MaterialIcons name="help-outline" size={24} color="#666" />
            <Text style={styles.actionButtonText}>Help & Support</Text>
            <MaterialIcons name="chevron-right" size={24} color="#999" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  header: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  headerContent: {
    marginBottom: 20,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  loginPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  loginText: {
    fontSize: 14,
    color: '#E8F4FD',
    opacity: 0.9,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 16,
    borderRadius: 12,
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
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  traitCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  traitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  traitIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  traitInfo: {
    flex: 1,
  },
  traitName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  traitDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  traitScore: {
    alignItems: 'center',
  },
  traitScoreText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  categoryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  categorySubtext: {
    fontSize: 14,
    color: '#666',
  },
  categoryMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  metric: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  metricLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  bottomSpacer: {
    height: 40,
  },
});