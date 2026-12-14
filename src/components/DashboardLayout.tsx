import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Building2,
  Menu,
  X,
  LogOut,
  Bell,
  User,
  LayoutDashboard,
  PlusCircle,
  FileSpreadsheet,
  Users,
  Briefcase,
  Map,
  Layers,
  BarChart3,
  Sliders,
  CheckCircle,
  Zap,
} from 'lucide-react';
import ByteCleanLogo, { ByteCleanMark } from './ByteCleanLogo';
import { useAuth } from '../context/AuthContext';
import { AppNotification } from '../types';
import { subscribeAdminRequests } from '../services/adminRequestService';

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  highlight?: boolean;
}

interface DashboardLayoutProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  children: React.ReactNode;
  notifications?: AppNotification[];
  onOpenNotification?: (complaintId?: string) => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  currentTab,
  onSelectTab,
  children,
  notifications = [],
  onOpenNotification,
}) => {
  const { profile, role, realRole, isDemoSession, switchRolePreview, setUserRole, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [pendingAdminCount, setPendingAdminCount] = useState(0);

  useEffect(() => {
    if (role === 'admin' && !isDemoSession) {
      const unsub = subscribeAdminRequests((reqs) => {
        setPendingAdminCount(reqs.filter((r) => r.status === 'pending').length);
      });
      return () => unsub();
    }
  }, [role, isDemoSession]);

  const unreadNotifs = notifications.filter((n) => !n.read);

  // Navigation Items per role
  const getNavItems = (): NavItem[] => {
    if (role === 'admin') {
      const items: NavItem[] = [
        { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
      ];

      // In Admin Demo only, completely remove the Admin Request option from the sidebar/navigation
      if (!isDemoSession) {
        items.push({
          id: 'admin-requests',
          label: 'Admin Requests',
          icon: ShieldAlert,
          badge: pendingAdminCount > 0 ? pendingAdminCount : undefined,
        });
      }

      items.push(
        { id: 'admin-complaints', label: 'Complaints', icon: FileSpreadsheet },
        { id: 'admin-map', label: 'Incident Map', icon: Map },
        { id: 'admin-staff', label: 'Staff Management', icon: Briefcase },
        { id: 'admin-people', label: 'People / Citizens', icon: Users },
        { id: 'admin-wards', label: 'Wards & Zones', icon: Layers },
        { id: 'admin-reports', label: 'Analytics & Reports', icon: BarChart3 },
        { id: 'admin-settings', label: 'System Settings', icon: Sliders },
      );

      return items;
    } else if (role === 'staff') {
      return [
        { id: 'staff-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'staff-assigned', label: 'Assigned Complaints', icon: Briefcase },
        { id: 'staff-inprogress', label: 'In Progress Tasks', icon: CheckCircle },
        { id: 'staff-resolved', label: 'Resolved History', icon: FileSpreadsheet },
        { id: 'staff-profile', label: 'My Officer Profile', icon: User },
      ];
    } else {
      // Citizen
      return [
        { id: 'citizen-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'citizen-raise', label: 'Raise a Complaint', icon: PlusCircle, highlight: true },
        { id: 'citizen-complaints', label: 'My Complaints', icon: FileSpreadsheet },
        { id: 'citizen-profile', label: 'Citizen Profile', icon: User },
      ];
    }
  };

  const navItems = getNavItems();

  const getRoleLabel = () => {
    if (role === 'admin') return 'Municipal Administrator';
    if (role === 'staff') return 'Sanitation Field Staff';
    return 'Registered Citizen';
  };

  const getRoleBadgeColor = () => {
    if (role === 'admin') return 'bg-purple-100 text-purple-800 border-purple-200';
    if (role === 'staff') return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-gray-600 hover:text-emerald-700 hover:bg-gray-100 rounded-lg transition"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div
              onClick={() => onSelectTab(role === 'admin' ? 'admin-dashboard' : role === 'staff' ? 'staff-dashboard' : 'citizen-dashboard')}
              className="flex items-center gap-2.5 cursor-pointer select-none"
            >
              <ByteCleanLogo variant="horizontal" size="sm" showTagline={true} />
            </div>
          </div>

          {/* Right Header: User pill & notifications */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                id="btn-notifications-dropdown"
                type="button"
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className="relative p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white" />
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">Notifications</span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {unreadNotifs.length} new
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-gray-400">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            setNotifDropdownOpen(false);
                            if (onOpenNotification) onOpenNotification(n.complaintId);
                          }}
                          className={`p-3 text-xs hover:bg-emerald-50/50 cursor-pointer transition ${
                            !n.read ? 'bg-emerald-50/20 font-medium' : 'text-gray-600'
                          }`}
                        >
                          <p className="font-semibold text-gray-900">{n.title}</p>
                          <p className="text-gray-600 mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-gray-400 mt-1">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Role Display: Interactive in Demo Mode, Locked single-role badge for authenticated accounts */}
            {isDemoSession ? (
              <div className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-gray-200 text-xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase px-1.5 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-500" />
                  Demo:
                </span>
                <button
                  id="btn-switch-admin"
                  type="button"
                  onClick={() => {
                    setUserRole('admin');
                    onSelectTab('admin-dashboard');
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold text-xs transition ${
                    role === 'admin' ? 'bg-purple-700 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Switch to Municipal Administrator view"
                >
                  Admin
                </button>
                <button
                  id="btn-switch-staff"
                  type="button"
                  onClick={() => {
                    setUserRole('staff');
                    onSelectTab('staff-dashboard');
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold text-xs transition ${
                    role === 'staff' ? 'bg-blue-700 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Switch to Municipal Staff view"
                >
                  Staff
                </button>
                <button
                  id="btn-switch-citizen"
                  type="button"
                  onClick={() => {
                    setUserRole('citizen');
                    onSelectTab('citizen-dashboard');
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold text-xs transition ${
                    role === 'citizen' ? 'bg-emerald-700 text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Switch to Citizen view"
                >
                  Citizen
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs bg-gray-50">
                <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Assigned Role:</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                    role === 'admin'
                      ? 'bg-purple-100 text-purple-800 border border-purple-200'
                      : role === 'staff'
                      ? 'bg-blue-100 text-blue-800 border border-blue-200'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {role}
                </span>
              </div>
            )}

            {/* Profile badge */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-gray-200">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs">
                {profile?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-gray-900 leading-none truncate max-w-[120px]">
                  {profile?.name || 'User'}
                </p>
                <span className={`inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.2 rounded border ${getRoleBadgeColor()}`}>
                  {getRoleLabel()}
                </span>
              </div>
            </div>

            {/* Sign Out Button */}
            <button
              id="btn-header-logout"
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Demo Mode Notice Banner */}
        {isDemoSession && (
          <div className="bg-amber-50 border-t border-amber-200/80 px-4 py-1.5 text-center text-xs text-amber-900 flex items-center justify-center gap-2">
            <span className="font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              Instant Demo Mode Active: You are testing the portal as <strong>{role?.toUpperCase()}</strong>.
            </span>
            <span className="text-amber-700 hidden sm:inline">•</span>
            <span className="text-amber-700 text-[11px] hidden sm:inline">
              Use the "View As" buttons above to toggle Admin, Staff, and Citizen views anytime.
            </span>
          </div>
        )}
      </header>

      {/* Main Container with Sidebar + Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs sticky top-22">
            <div className="mb-4 pb-3 border-b border-gray-100 px-2">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                {role?.toUpperCase()} PORTAL
              </p>
              <p className="text-xs font-semibold text-gray-800 truncate mt-0.5">
                {profile?.email}
              </p>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`sidebar-link-${item.id}`}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors text-left ${
                      isActive
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : item.highlight
                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.highlight ? 'text-emerald-700' : 'text-gray-500'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge !== undefined && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-8 pt-4 border-t border-gray-100 px-2">
              <div className="bg-slate-50 p-3 rounded-xl border border-gray-200 text-[11px] text-gray-600">
                <p className="font-semibold text-gray-800">24/7 Helpline</p>
                <p className="text-gray-500 mt-0.5">Toll-Free: 1800-425-MUNI</p>
                <p className="text-emerald-700 font-medium mt-1">support@byteclean.gov</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[80vw] bg-white h-full p-5 shadow-2xl flex flex-col z-10">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <ByteCleanLogo variant="horizontal" size="xs" showTagline={false} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-3 border-b border-gray-100">
                <p className="text-xs font-bold text-gray-800">{profile?.name}</p>
                <p className="text-[11px] text-gray-500 truncate">{profile?.email}</p>
                <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded border ${getRoleBadgeColor()}`}>
                  {getRoleLabel()}
                </span>
              </div>

              <nav className="flex-1 overflow-y-auto py-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                        isActive
                          ? 'bg-emerald-700 text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge !== undefined && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-xl border border-rose-200 mt-auto"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
};
