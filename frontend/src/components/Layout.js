import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Thermometer,
  Wind,
  Droplets,
  Upload,
  Users,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { Button } from './ui/button';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Thermometer, label: 'Chillers', path: '/chillers' },
    { icon: Droplets, label: 'Pumps', path: '/pumps' },
    { icon: Wind, label: 'Cooling Towers', path: '/cooling-towers' },
    { icon: Upload, label: 'Data Upload', path: '/upload' },
  ];

  if (isAdmin) {
    menuItems.push({ icon: Users, label: 'Users', path: '/users' });
  }

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full bg-primary text-primary-foreground w-64 z-30 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-slate-700">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-heading font-bold">CWP Monitor</h1>
              <button
                onClick={toggleSidebar}
                className="lg:hidden text-white hover:text-slate-300"
                data-testid="close-sidebar-btn"
              >
                <X size={24} />
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    if (window.innerWidth < 1024) toggleSidebar();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                    isActive
                      ? 'bg-accent text-white'
                      : 'hover:bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                  data-testid={`nav-${item.path.slice(1) || 'dashboard'}`}
                >
                  <Icon size={20} strokeWidth={1.5} />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* User Info & Logout */}
          <div className="p-4 border-t border-slate-700">
            <div className="mb-3 px-2">
              <p className="text-sm text-slate-400">Logged in as</p>
              <p className="text-sm font-medium truncate">{user?.email}</p>
              <p className="text-xs text-slate-500 mt-1 uppercase">{user?.role}</p>
            </div>
            <Button
              onClick={logout}
              variant="ghost"
              className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800"
              data-testid="logout-btn"
            >
              <LogOut size={20} className="mr-3" strokeWidth={1.5} />
              Logout
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
};

export const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      {/* Main Content */}
      <div className="lg:ml-64">
        {/* Header */}
        <header className="bg-surface border-b border-border sticky top-0 z-10">
          <div className="flex items-center justify-between px-4 lg:px-8 py-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden text-foreground"
              data-testid="open-sidebar-btn"
            >
              <Menu size={24} />
            </button>
            <h2 className="text-lg font-heading font-semibold text-foreground">
              Chilled Water Plant Analytics
            </h2>
            <div className="w-10 lg:w-auto" /> {/* Spacer for mobile */}
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
