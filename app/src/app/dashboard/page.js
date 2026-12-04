'use client';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, BrainCircuit, Sparkles, Target, TrendingUp } from 'lucide-react';
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';
import { Radar } from 'react-chartjs-2';
import { useApp } from '@/context/AppContext';
import { skills } from '@/data/mockData';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export default function DashboardPage() {
  const { currentUser, gapData, quizHistory, enrolledCourses, theme } = useApp();

  const isLight = theme === 'light';
  const textColor = isLight ? '#0f172a' : '#f5f0eb';
  const textMuted = isLight ? '#64748b' : '#9a938c';
  const gridColor = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)';
  const topGap = gapData?.gapList?.[0];

  const radarData = {
    labels: skills,
    datasets: [
      {
        label: 'Current Level',
        data: skills.map((s) => gapData.gaps[s]?.current || 0),
        backgroundColor: 'rgba(240, 90, 40, 0.22)',
        borderColor: '#f05a28',
        borderWidth: 2,
        pointBackgroundColor: '#f05a28',
        pointRadius: 4,
      },
      {
        label: 'Target Requirement',
        data: skills.map((s) => gapData.gaps[s]?.required || 0),
        backgroundColor: 'rgba(148, 163, 184, 0.08)',
        borderColor: textMuted,
        borderWidth: 1.5,
        borderDash: [5, 5],
        pointBackgroundColor: textMuted,
        pointRadius: 3,
      },
    ],
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        min: 0,
        max: 100,
        ticks: { stepSize: 25, color: textMuted, backdropColor: 'transparent', font: { size: 10 } },
        grid: { color: gridColor },
        angleLines: { color: gridColor },
        pointLabels: { color: textColor, font: { size: 11, weight: '600' } },
      },
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: textMuted, boxWidth: 12, padding: 16, font: { size: 12 } },
      },
    },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.2, margin: '0 0 6px' }}>
            {currentUser.name}
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', letterSpacing: '0.01em', margin: 0 }}>
            {currentUser.role} · {currentUser.department} · {currentUser.cadre}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link href="/quiz" className="btn-secondary" style={{ textDecoration: 'none' }}>
            <BrainCircuit size={16} /> Take Assessment
          </Link>
          <Link href="/quiz-generator" className="btn-primary" style={{ textDecoration: 'none' }}>
            <Sparkles size={16} /> Generate Quiz
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        <div className="card" style={{ padding: '20px 22px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-tertiary)', marginBottom: 10 }}>
            Readiness
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', color: 'var(--primary)', lineHeight: 1 }}>
            {gapData.overallScore}%
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-tertiary)', marginBottom: 10 }}>
            Priority Gap
          </div>
          <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.25 }}>
            {topGap ? topGap.skill : 'On Target'}
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-tertiary)', marginBottom: 10 }}>
            Quizzes
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
            {quizHistory.length}
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-tertiary)', marginBottom: 10 }}>
            Courses
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
            {enrolledCourses.length}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="dashboard-grid">
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.015em', margin: 0 }}>
              Competency Radar
            </h2>
            <Target size={17} style={{ color: 'var(--primary)' }} />
          </div>
          <div style={{ height: 320 }}>
            <Radar data={radarData} options={radarOptions} />
          </div>
        </div>

        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.015em', margin: 0 }}>
              Skill Breakdown
            </h2>
            <Link href="/recommendations" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--primary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              Courses <ArrowUpRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {gapData.gapList.map((item) => (
              <div key={item.skill}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ fontWeight: 500, letterSpacing: '-0.005em' }}>{item.skill}</span>
                  <span style={{ color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>
                    {item.current}/{item.required}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${item.percentage}%`,
                      background: item.gap > 25 ? '#ef4444' : item.gap > 10 ? '#f59e0b' : '#22c55e',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.015em', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={16} style={{ color: 'var(--primary)' }} /> Recent Attempts
          </h2>
          <Link href="/recommendations" className="btn-secondary" style={{ textDecoration: 'none', padding: '6px 12px', fontSize: 12.5 }}>
            <BookOpen size={14} /> Courses
          </Link>
        </div>

        {quizHistory.length === 0 ? (
          <p style={{ fontSize: 13.5, color: 'var(--text-tertiary)', margin: 0 }}>
            No completed quizzes yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {quizHistory.slice(0, 5).map((attempt, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'var(--bg-secondary)',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{attempt.quizTitle || attempt.skill}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{attempt.skill}</div>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: attempt.score >= 70 ? '#22c55e' : 'var(--primary)' }}>
                  {attempt.score}%
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
