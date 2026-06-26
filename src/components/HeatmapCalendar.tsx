// components/HeatmapCalendar.tsx — 🆕 New file
// GitHub contribution-graph style calendar. No third-party library.

import { ScrollView, View, Text, StyleSheet } from 'react-native';
import type { DailyStudyEntry } from '../types';

interface HeatmapCalendarProps {
  data: DailyStudyEntry[];    // all days with sessions, from getAllDailyTotals()
  weeksToShow?: number;       // default: 26 (6 months)
}

function getIntensityColor(minutes: number): string {
  if (minutes === 0)   return '#E8E8E5'; // no study
  if (minutes < 30)    return '#9FE1CB'; // light teal
  if (minutes < 60)    return '#5DCAA5'; // medium teal
  if (minutes < 120)   return '#1D9E75'; // strong teal
  return                      '#085041'; // deep teal — 2+ hours
}

const CELL_SIZE = 12;
const CELL_GAP  = 2;

export function HeatmapCalendar({ data, weeksToShow = 26 }: HeatmapCalendarProps) {
  const minutesMap = new Map(data.map(d => [d.date, d.total_minutes]));

  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sunday
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const lastMonday = new Date(today);
  lastMonday.setDate(today.getDate() + mondayOffset);

  // Build grid: oldest column first, newest last
  const columns: Array<Array<{ date: string; minutes: number }>> = [];

  for (let w = weeksToShow - 1; w >= 0; w--) {
    const column: Array<{ date: string; minutes: number }> = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(lastMonday);
      date.setDate(lastMonday.getDate() - w * 7 + d);
      const dateStr = date.toISOString().split('T')[0];
      const isFuture = date > today;
      column.push({
        date:    dateStr,
        minutes: isFuture ? -1 : (minutesMap.get(dateStr) ?? 0),
        // -1 = future date, render transparent
      });
    }
    columns.push(column);
  }

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: CELL_GAP }}
      >
        <View style={{ flexDirection: 'row', gap: CELL_GAP }}>
          {columns.map((column, colIndex) => (
            <View key={colIndex} style={{ flexDirection: 'column', gap: CELL_GAP }}>
              {column.map((cell, rowIndex) => (
                <View
                  key={rowIndex}
                  style={{
                    width:           CELL_SIZE,
                    height:          CELL_SIZE,
                    borderRadius:    2,
                    backgroundColor:
                      cell.minutes === -1
                        ? 'transparent'
                        : getIntensityColor(cell.minutes),
                  }}
                  accessibilityLabel={
                    cell.minutes >= 0
                      ? `${cell.date}: ${cell.minutes} minutes studied`
                      : undefined
                  }
                />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendLabel}>Less</Text>
        {[0, 15, 45, 90, 150].map(min => (
          <View
            key={min}
            style={[styles.legendCell, { backgroundColor: getIntensityColor(min) }]}
          />
        ))}
        <Text style={styles.legendLabel}>More</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  legendLabel: {
    fontSize: 10,
    color: '#A0A09C',
  },
  legendCell: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
