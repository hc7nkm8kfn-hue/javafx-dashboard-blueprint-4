import React, { useState } from 'react';
import {
  INITIAL_RESERVOIRS,
  INITIAL_RAINFALL_RECORDS,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_PREDICTION_HISTORY,
} from './data/mockData';
import { Reservoir, RainfallRecord, User, AuditLogEntry, PredictionRun, UserRole } from './types';
import { DesktopHeader } from './components/DesktopHeader';
import { Sidebar, NavTab } from './components/Sidebar';
import { SplashScreen } from './components/SplashScreen';

// Views
import { DashboardView } from './views/DashboardView';
import { ReservoirView } from './views/ReservoirView';
import { RainfallView } from './views/RainfallView';
import { CSVImportView } from './views/CSVImportView';
import { PredictionView } from './views/PredictionView';
import { ChartsView } from './views/ChartsView';
import { WaterTankView } from './views/WaterTankView';
import { SimulatorView } from './views/SimulatorView';
import { HistoryView } from './views/HistoryView';
import { ReportView } from './views/ReportView';
import { UserManagementView } from './views/UserManagementView';
import { JavaCodeView } from './views/JavaCodeView';

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [userRole, setUserRole] = useState<UserRole>('ADMIN');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('aquacast_theme');
    return (saved === 'light' || saved === 'dark') ? saved : 'dark';
  });

  React.useEffect(() => {
    localStorage.setItem('aquacast_theme', theme);
  }, [theme]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // App Master Datasets
  const [reservoirs, setReservoirs] = useState<Reservoir[]>(INITIAL_RESERVOIRS);
  const [rainfallRecords, setRainfallRecords] = useState<RainfallRecord[]>(INITIAL_RAINFALL_RECORDS);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [predictionHistory, setPredictionHistory] = useState<PredictionRun[]>(
    INITIAL_PREDICTION_HISTORY
  );

  // Handlers
  const handleAddReservoir = (newRes: Omit<Reservoir, 'id'>) => {
    const created: Reservoir = {
      ...newRes,
      id: Date.now(),
    };
    setReservoirs([...reservoirs, created]);

    // Audit Log
    addAuditLog('CREATE_RESERVOIR', 'Reservoir', `Added new reservoir ${created.name}`);
  };

  const handleUpdateReservoir = (updatedRes: Reservoir) => {
    setReservoirs(reservoirs.map((r) => (r.id === updatedRes.id ? updatedRes : r)));
    addAuditLog('UPDATE_RESERVOIR', 'Reservoir', `Updated details for ${updatedRes.name}`);
  };

  const handleDeleteReservoir = (id: number) => {
    const res = reservoirs.find((r) => r.id === id);
    setReservoirs(reservoirs.filter((r) => r.id !== id));
    if (res) {
      addAuditLog('DELETE_RESERVOIR', 'Reservoir', `Soft deleted reservoir ${res.name}`);
    }
  };

  const handleAddRainfallRecord = (newRec: Omit<RainfallRecord, 'id'>) => {
    const created: RainfallRecord = {
      ...newRec,
      id: Date.now(),
    };
    setRainfallRecords([...rainfallRecords, created]);
    addAuditLog('MANUAL_RAINFALL_ENTRY', 'Rainfall', `Added ${newRec.rainfallMm}mm rain for ${newRec.reservoirName}`);
  };

  const handleDeleteRainfallRecord = (id: number) => {
    setRainfallRecords(rainfallRecords.filter((r) => r.id !== id));
    addAuditLog('DELETE_RAINFALL', 'Rainfall', `Deleted rainfall record #${id}`);
  };

  const handleImportRecords = (newRecords: Omit<RainfallRecord, 'id'>[]) => {
    const prepared: RainfallRecord[] = newRecords.map((r, idx) => ({
      ...r,
      id: Date.now() + idx,
    }));
    setRainfallRecords([...rainfallRecords, ...prepared]);
    addAuditLog('CSV_IMPORT', 'Rainfall', `Bulk imported ${prepared.length} rainfall rows from CSV`);
  };

  const handleSavePredictionRun = (run: Omit<PredictionRun, 'id'>) => {
    const created: PredictionRun = {
      ...run,
      id: Date.now(),
    };
    setPredictionHistory([created, ...predictionHistory]);
    addAuditLog(
      'SAVE_FORECAST_RUN',
      'Forecast',
      `Saved ${run.algorithm} forecast for ${run.reservoirName} (MAE: ${run.maeScore})`
    );
  };

  const handleDeleteHistory = (id: number) => {
    setPredictionHistory(predictionHistory.filter((p) => p.id !== id));
    addAuditLog('DELETE_FORECAST_HISTORY', 'Forecast', `Deleted prediction history run #${id}`);
  };

  const handleToggleUserActive = (id: number) => {
    setUsers(
      users.map((u) => {
        if (u.id === id) {
          const updated = { ...u, isActive: !u.isActive };
          addAuditLog(
            'USER_STATUS_CHANGE',
            'User',
            `User ${u.username} ${updated.isActive ? 'activated' : 'deactivated'}`
          );
          return updated;
        }
        return u;
      })
    );
  };

  const addAuditLog = (action: string, entityType: string, description: string) => {
    const newLog: AuditLogEntry = {
      id: Date.now(),
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      userName: userRole === 'ADMIN' ? 'admin' : 'analyst_sharma',
      action,
      entityType,
      description,
    };
    setAuditLogs((prev) => [...prev, newLog]);
  };

  const handleRefreshData = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 600);
  };

  // Critical Count
  const criticalCount = reservoirs.filter((r) => (r.currentLevelMcm / r.maxCapacityMcm) * 100 < 25).length;

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
        theme === 'dark' ? 'bg-[#0B1622] text-[#E8EAED]' : 'bg-[#F0F4F8] text-[#1A1A2E]'
      }`}
    >
      {/* Splash Screen Modal */}
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      {/* Top Desktop JavaFX Header */}
      <DesktopHeader
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        userRole={userRole}
        onRoleChange={setUserRole}
        theme={theme}
        onThemeToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        onReplaySplash={() => setShowSplash(true)}
        onRefreshData={handleRefreshData}
        isRefreshing={isRefreshing}
      />

      {/* Main Container with Sidebar + Content Stage */}
      <div className="flex flex-1 overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          userRole={userRole}
          reservoirCount={reservoirs.length}
          criticalCount={criticalCount}
        />

        {/* Dynamic Content View Area */}
        <main className="flex-1 overflow-y-auto bg-[#0B1622]">
          {activeTab === 'dashboard' && (
            <DashboardView
              reservoirs={reservoirs}
              rainfallRecords={rainfallRecords}
              auditLogs={auditLogs}
              onNavigateTab={setActiveTab}
              onSelectReservoir={() => {}}
            />
          )}

          {activeTab === 'reservoirs' && (
            <ReservoirView
              reservoirs={reservoirs}
              onAddReservoir={handleAddReservoir}
              onUpdateReservoir={handleUpdateReservoir}
              onDeleteReservoir={handleDeleteReservoir}
            />
          )}

          {activeTab === 'rainfall' && (
            <RainfallView
              rainfallRecords={rainfallRecords}
              reservoirs={reservoirs}
              onAddRecord={handleAddRainfallRecord}
              onDeleteRecord={handleDeleteRainfallRecord}
            />
          )}

          {activeTab === 'csv-import' && (
            <CSVImportView reservoirs={reservoirs} onImportRecords={handleImportRecords} />
          )}

          {activeTab === 'prediction' && (
            <PredictionView
              reservoirs={reservoirs}
              rainfallRecords={rainfallRecords}
              onSavePredictionRun={handleSavePredictionRun}
            />
          )}

          {activeTab === 'charts' && (
            <ChartsView reservoirs={reservoirs} rainfallRecords={rainfallRecords} />
          )}

          {activeTab === 'tank-anim' && <WaterTankView reservoirs={reservoirs} />}

          {activeTab === 'simulator' && <SimulatorView reservoirs={reservoirs} />}

          {activeTab === 'history' && (
            <HistoryView
              predictionHistory={predictionHistory}
              onDeleteHistory={handleDeleteHistory}
              reservoirs={reservoirs}
            />
          )}

          {activeTab === 'reports' && (
            <ReportView reservoirs={reservoirs} rainfallRecords={rainfallRecords} />
          )}

          {activeTab === 'users' && (
            <UserManagementView
              users={users}
              auditLogs={auditLogs}
              onToggleUserActive={handleToggleUserActive}
            />
          )}

          {activeTab === 'java-code' && <JavaCodeView />}
        </main>
      </div>
    </div>
  );
}
