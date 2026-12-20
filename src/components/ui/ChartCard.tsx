import React, { useEffect, useRef } from 'react';
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
  type ChartConfiguration,
} from 'chart.js';
import { useNeuro } from '../../context/NeuroContext';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler
);

interface ChartCardProps {
  title: string;
  subtitle?: string;
  config: ChartConfiguration;
  heightClass?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  config,
  heightClass = 'h-56 sm:h-64',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const { workspace } = useNeuro();
  const isDark = workspace.profile.theme === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.08)';
    const isCircular = config.type === 'doughnut' || config.type === 'pie';

    const themedConfig: ChartConfiguration = {
      ...config,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { left: 4, right: 4, top: 2, bottom: 0 },
        },
        ...config.options,
        plugins: {
          legend: {
            position: isCircular ? 'bottom' : 'top',
            labels: {
              color: textColor,
              boxWidth: 10,
              padding: 12,
              font: { family: "'DM Sans', sans-serif", size: 11 },
            },
            ...config.options?.plugins?.legend,
          },
          tooltip: {
            backgroundColor: isDark ? '#0F172A' : '#1E293B',
            titleColor: '#F8FAFC',
            bodyColor: '#CBD5E1',
            borderColor: 'rgba(148, 163, 184, 0.2)',
            borderWidth: 1,
            padding: 10,
            ...config.options?.plugins?.tooltip,
          },
          ...config.options?.plugins,
        },
        scales: isCircular
          ? undefined
          : {
              x: {
                ticks: {
                  color: textColor,
                  font: { size: 10 },
                  autoSkip: true,
                  maxRotation: 35,
                  minRotation: 0,
                  callback(value) {
                    const raw = this.getLabelForValue(Number(value));
                    if (typeof raw === 'string' && raw.length > 14) {
                      return `${raw.slice(0, 13)}…`;
                    }
                    return raw;
                  },
                },
                grid: { color: gridColor },
              },
              y: {
                ticks: { color: textColor, font: { size: 10 }, precision: 0 },
                grid: { color: gridColor },
                beginAtZero: true,
                ...((config.options?.scales as { y?: Record<string, unknown> } | undefined)?.y ?? {}),
              },
            },
      },
    };

    chartInstanceRef.current = new Chart(canvas, themedConfig);

    return () => {
      chartInstanceRef.current?.destroy();
      chartInstanceRef.current = null;
    };
  }, [config, isDark]);

  return (
    <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 overflow-hidden">
      <div className="mb-3 sm:mb-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        {subtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      <div className={`relative w-full ${heightClass}`}>
        <canvas ref={canvasRef} aria-label={title} />
      </div>
    </section>
  );
};
