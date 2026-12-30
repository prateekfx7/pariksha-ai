'use client';
import { useApp } from '@/context/AppContext';
import OfficerDashboard from '@/components/OfficerDashboard';
import TrainerDashboard from '@/components/TrainerDashboard';

export default function DashboardPage() {
  const { user } = useApp();
  return user.accountType === 'trainer' ? <TrainerDashboard /> : <OfficerDashboard />;
}
