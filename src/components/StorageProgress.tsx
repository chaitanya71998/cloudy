import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {theme} from '../theme/theme';
import {formatFileSize} from '../utils/format';

interface StorageProgressProps {
  used: number;
  total: number;
}

export const StorageProgress: React.FC<StorageProgressProps> = ({
  used,
  total,
}) => {
  const percentage = (used / total) * 100;
  const usedGB = used / (1024 * 1024 * 1024);
  const totalGB = total / (1024 * 1024 * 1024);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>Storage</Text>
        <Text style={styles.usage}>
          {usedGB.toFixed(2)} GB / {totalGB.toFixed(2)} GB
        </Text>
      </View>
      <View style={styles.progressBarContainer}>
        <View
          style={[
            styles.progressBar,
            {width: `${Math.min(percentage, 100)}%`},
          ]}
        />
      </View>
      <Text style={styles.percentage}>{percentage.toFixed(1)}% used</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  label: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  usage: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
    marginBottom: theme.spacing.xs,
  },
  progressBar: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.sm,
  },
  percentage: {
    ...theme.typography.caption,
    color: theme.colors.textTertiary,
  },
});

