import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Colors, Fonts } from '@/src/constants/theme';
import type { ActivityDay, Timeframe } from '@/src/lib/types';
import type { CategoryScore, HorizonStat } from './WorkspaceProvider';

const HORIZON_COLORS: Record<
  Timeframe,
  { id: string; start: string; end: string }
> = {
  week: { id: 'grad-week', start: '#38BDF8', end: '#2DD4BF' },
  month: { id: 'grad-month', start: '#818CF8', end: '#38BDF8' },
  year: { id: 'grad-year', start: '#C084FC', end: '#F59E0B' },
};

export function formatShortDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  return `${months[m] ?? parts[1]} ${d}`;
}

export function RadialRing({
  value,
  timeframe,
  size = 92,
}: {
  value: number;
  timeframe: Timeframe;
  size?: number;
}) {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;
  const colors = HORIZON_COLORS[timeframe];

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: [{ rotate: '-90deg' }] }}
      >
        <Defs>
          <SvgLinearGradient id={colors.id} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={colors.start} />
            <Stop offset="100%" stopColor={colors.end} />
          </SvgLinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${colors.id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.ringCenter}>
          <Text style={styles.ringValue}>{clamped}%</Text>
        </View>
      </View>
    </View>
  );
}

export interface VelocityPoint {
  label: string;
  output: number;
  focusHours: number;
}

export function VelocityAreaChart({ data }: { data: VelocityPoint[] }) {
  const { width: screenWidth } = useWindowDimensions();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const chartWidth = Math.min(640, Math.max(260, screenWidth - 72));
  const chartHeight = 190;
  const padLeft = 28;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const { maxVal, outputLine, outputArea, focusLine, focusArea, coords } = useMemo(() => {
    if (data.length === 0) {
      return {
        maxVal: 10,
        outputLine: '',
        outputArea: '',
        focusLine: '',
        focusArea: '',
        coords: [] as Array<{ x: number; yOut: number; yFocus: number }>,
      };
    }

    const peak = Math.max(
      4,
      ...data.map((d) => Math.max(d.output, d.focusHours))
    );

    const pts = data.map((d, idx) => {
      const x =
        data.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (data.length - 1)) * plotW;
      const yOut = padTop + plotH - (d.output / peak) * plotH;
      const yFocus = padTop + plotH - (d.focusHours / peak) * plotH;
      return { x, yOut, yFocus };
    });

    const buildLine = (key: 'yOut' | 'yFocus') =>
      pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p[key].toFixed(1)}`)
        .join(' ');

    const baselineY = padTop + plotH;
    const buildArea = (key: 'yOut' | 'yFocus') => {
      if (pts.length === 0) return '';
      const line = buildLine(key);
      return `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${baselineY} L ${pts[0].x.toFixed(1)} ${baselineY} Z`;
    };

    return {
      maxVal: peak,
      outputLine: buildLine('yOut'),
      outputArea: buildArea('yOut'),
      focusLine: buildLine('yFocus'),
      focusArea: buildArea('yFocus'),
      coords: pts,
    };
  }, [data, plotH, plotW]);

  if (data.length === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={styles.emptyChartText}>
          Complete tasks or update targets to generate velocity trends.
        </Text>
      </View>
    );
  }

  const activePoint =
    selectedIndex !== null && data[selectedIndex]
      ? data[selectedIndex]
      : data[data.length - 1];

  const tickIndices = [0, Math.floor((data.length - 1) / 2), data.length - 1].filter(
    (v, idx, arr) => arr.indexOf(v) === idx && data[v]
  );

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={styles.legendGroup}>
          <View style={[styles.legendDot, { backgroundColor: Colors.sky }]} />
          <Text style={styles.legendLabel}>Momentum: {activePoint.output}</Text>
          <View
            style={[
              styles.legendDot,
              { backgroundColor: Colors.teal, marginLeft: 10 },
            ]}
          />
          <Text style={styles.legendLabel}>Focus: {activePoint.focusHours}h</Text>
        </View>
        <Text style={styles.legendDate}>{activePoint.label}</Text>
      </View>

      <Svg width={chartWidth} height={chartHeight}>
        <Defs>
          <SvgLinearGradient id="outFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="5%" stopColor="#38BDF8" stopOpacity={0.4} />
            <Stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
          </SvgLinearGradient>
          <SvgLinearGradient id="focFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.3} />
            <Stop offset="95%" stopColor="#2DD4BF" stopOpacity={0} />
          </SvgLinearGradient>
        </Defs>

        {[0, 0.5, 1].map((frac, idx) => {
          const y = padTop + plotH * (1 - frac);
          const val = Math.round(maxVal * frac);
          return (
            <G key={`grid-${idx}`}>
              <Line
                x1={padLeft}
                y1={y}
                x2={chartWidth - padRight}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 4}
                fill={Colors.textMuted}
                fontSize={10}
                textAnchor="end"
              >
                {val}
              </SvgText>
            </G>
          );
        })}

        {outputArea ? <Path d={outputArea} fill="url(#outFill)" /> : null}
        {focusArea ? <Path d={focusArea} fill="url(#focFill)" /> : null}
        {outputLine ? (
          <Path d={outputLine} fill="none" stroke="#38BDF8" strokeWidth={2.2} />
        ) : null}
        {focusLine ? (
          <Path d={focusLine} fill="none" stroke="#2DD4BF" strokeWidth={1.8} />
        ) : null}

        {tickIndices.map((idx) => (
          <SvgText
            key={`x-${idx}`}
            x={coords[idx]?.x ?? padLeft}
            y={chartHeight - 6}
            fill={Colors.textMuted}
            fontSize={10}
            textAnchor={idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle'}
          >
            {data[idx].label}
          </SvgText>
        ))}

        {coords.map((pt, idx) => (
          <Circle
            key={`pt-${idx}`}
            cx={pt.x}
            cy={pt.yOut}
            r={selectedIndex === idx ? 4.5 : 2.2}
            fill={selectedIndex === idx ? '#FFFFFF' : '#38BDF8'}
            onPress={() => setSelectedIndex(idx)}
          />
        ))}
      </Svg>
    </View>
  );
}

export function CategoryRadarChart({
  data,
}: {
  data: CategoryScore[];
}) {
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 72;
  const count = data.length || 5;

  const getVertex = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const gridLevels = [0.25, 0.5, 0.75, 1];
  const valuePoints = data
    .map((item, idx) => {
      const ratio = Math.max(0.06, Math.min(1, item.score / 100));
      const pt = getVertex(idx, ratio);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {gridLevels.map((lvl, lvlIdx) => {
          const pts = Array.from({ length: count }, (_, idx) => {
            const p = getVertex(idx, lvl);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <Polygon
              key={`ring-${lvlIdx}`}
              points={pts}
              fill="none"
              stroke="rgba(255,255,255,0.10)"
              strokeWidth={1}
            />
          );
        })}

        {data.map((item, idx) => {
          const outer = getVertex(idx, 1);
          const labelPt = getVertex(idx, 1.24);
          return (
            <G key={item.category}>
              <Line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth={1}
              />
              <SvgText
                x={labelPt.x}
                y={labelPt.y + 4}
                fill={Colors.textSecondary}
                fontSize={11}
                textAnchor="middle"
              >
                {item.category}
              </SvgText>
            </G>
          );
        })}

        {valuePoints ? (
          <Polygon
            points={valuePoints}
            fill="#6366F1"
            fillOpacity={0.34}
            stroke="#818CF8"
            strokeWidth={2}
          />
        ) : null}
      </Svg>

      <View style={styles.radarGrid}>
        {data.map((c) => (
          <View key={c.category} style={styles.radarCell}>
            <Text style={styles.radarScore}>{c.score}%</Text>
            <Text style={styles.radarCat} numberOfLines={1}>
              {c.category}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function HorizonBarChart({ horizons }: { horizons: HorizonStat[] }) {
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.min(540, Math.max(260, screenWidth - 72));
  const chartHeight = 180;
  const padLeft = 28;
  const padRight = 16;
  const padTop = 14;
  const padBottom = 28;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const maxCount = Math.max(
    1,
    ...horizons.map((h) => Math.max(h.total, h.achieved))
  );

  const groupW = plotW / Math.max(1, horizons.length);
  const barW = Math.min(26, groupW * 0.28);

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={styles.legendGroup}>
          <View style={[styles.legendDot, { backgroundColor: '#475569' }]} />
          <Text style={styles.legendLabel}>Planned</Text>
          <View
            style={[
              styles.legendDot,
              { backgroundColor: Colors.sky, marginLeft: 12 },
            ]}
          />
          <Text style={styles.legendLabel}>Achieved</Text>
        </View>
      </View>

      <Svg width={chartWidth} height={chartHeight}>
        {[0, 0.5, 1].map((frac, idx) => {
          const y = padTop + plotH * (1 - frac);
          const val = Math.round(maxCount * frac);
          return (
            <G key={`bar-grid-${idx}`}>
              <Line
                x1={padLeft}
                y1={y}
                x2={chartWidth - padRight}
                y2={y}
                stroke="rgba(255,255,255,0.07)"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 4}
                fill={Colors.textMuted}
                fontSize={10}
                textAnchor="end"
              >
                {val}
              </SvgText>
            </G>
          );
        })}

        {horizons.map((h, idx) => {
          const centerX = padLeft + groupW * idx + groupW / 2;
          const plannedH = (h.total / maxCount) * plotH;
          const achievedH = (h.achieved / maxCount) * plotH;
          return (
            <G key={h.timeframe}>
              <Rect
                x={centerX - barW - 3}
                y={padTop + plotH - plannedH}
                width={barW}
                height={Math.max(2, plannedH)}
                rx={5}
                fill="#475569"
              />
              <Rect
                x={centerX + 3}
                y={padTop + plotH - achievedH}
                width={barW}
                height={Math.max(2, achievedH)}
                rx={5}
                fill="#38BDF8"
              />
              <SvgText
                x={centerX}
                y={chartHeight - 8}
                fill={Colors.textSecondary}
                fontSize={11}
                textAnchor="middle"
              >
                {h.label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

function getHeatmapColor(day: ActivityDay): { bg: string; border: string } {
  const score = day.tasksCompleted + day.targetUpdates * 2;
  if (score === 0) {
    return { bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.05)' };
  }
  if (score <= 2) {
    return { bg: 'rgba(14,165,233,0.28)', border: 'rgba(56,189,248,0.24)' };
  }
  if (score <= 5) {
    return { bg: 'rgba(56,189,248,0.52)', border: 'rgba(125,211,252,0.40)' };
  }
  if (score <= 8) {
    return { bg: 'rgba(45,212,191,0.75)', border: 'rgba(153,246,228,0.45)' };
  }
  return { bg: '#5EEAD4', border: 'rgba(255,255,255,0.60)' };
}

export function ConsistencyHeatmap({ days }: { days: ActivityDay[] }) {
  const [selectedDay, setSelectedDay] = useState<ActivityDay | null>(null);
  const activeDay = selectedDay ?? days[days.length - 1] ?? null;

  // Arrange up to 84 days in 12 columns of 7 rows
  const columns = useMemo(() => {
    const padded = [...days];
    const cols: ActivityDay[][] = [];
    for (let i = 0; i < padded.length; i += 7) {
      cols.push(padded.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  return (
    <View>
      <View style={styles.heatmapLegend}>
        <Text style={styles.heatmapLegendText}>Less</Text>
        <View style={[styles.heatmapSwatch, { backgroundColor: 'rgba(255,255,255,0.06)' }]} />
        <View style={[styles.heatmapSwatch, { backgroundColor: 'rgba(14,165,233,0.3)' }]} />
        <View style={[styles.heatmapSwatch, { backgroundColor: 'rgba(56,189,248,0.6)' }]} />
        <View style={[styles.heatmapSwatch, { backgroundColor: '#5EEAD4' }]} />
        <Text style={styles.heatmapLegendText}>More</Text>
      </View>

      {days.length === 0 ? (
        <View style={styles.emptyChart}>
          <Text style={styles.emptyChartText}>
            Complete tasks or update targets to populate daily momentum.
          </Text>
        </View>
      ) : (
        <View style={styles.heatmapRow}>
          {columns.map((col, cIdx) => (
            <View key={`col-${cIdx}`} style={styles.heatmapCol}>
              {col.map((day) => {
                const { bg, border } = getHeatmapColor(day);
                const isSelected = activeDay?.date === day.date;
                return (
                  <Pressable
                    key={day.date}
                    onPress={() => setSelectedDay(day)}
                    accessibilityLabel={`${day.date}: ${day.tasksCompleted} tasks, ${day.targetUpdates} target updates`}
                    style={[
                      styles.heatmapCell,
                      {
                        backgroundColor: bg,
                        borderColor: isSelected ? '#FFFFFF' : border,
                        borderWidth: isSelected ? 1.5 : 1,
                      },
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      )}

      <View style={styles.heatmapFooter}>
        {activeDay ? (
          <>
            <Text style={styles.heatmapDate}>{formatShortDate(activeDay.date)}</Text>
            <Text style={styles.heatmapStats}>
              {activeDay.tasksCompleted} tasks · {activeDay.targetUpdates} target updates ·{' '}
              {activeDay.focusMinutes}m focus
            </Text>
          </>
        ) : (
          <Text style={styles.heatmapStats}>Tap any day once logged to inspect activity.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ringCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 17,
    color: '#FFFFFF',
  },
  emptyChart: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  emptyChartText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  legendGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  legendDate: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    color: Colors.textMuted,
  },
  radarGrid: {
    flexDirection: 'row',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 12,
    marginTop: 6,
  },
  radarCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  radarScore: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 13,
    color: Colors.text,
  },
  radarCat: {
    fontFamily: Fonts.sans,
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginBottom: 10,
  },
  heatmapLegendText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.textMuted,
  },
  heatmapSwatch: {
    width: 11,
    height: 11,
    borderRadius: 3,
  },
  heatmapRow: {
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  heatmapCol: {
    flex: 1,
    gap: 4,
  },
  heatmapCell: {
    aspectRatio: 1,
    width: '100%',
    borderRadius: 4,
  },
  heatmapFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 12,
    marginTop: 10,
  },
  heatmapDate: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.text,
  },
  heatmapStats: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    color: Colors.textMuted,
  },
});
