import React, { useEffect, useState } from 'react';
import { LogOut, Menu, Settings, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PizzaHubStamp } from '../components/Navbar';

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface DashboardLayoutProps {
  roleLabel: string;
  navItems: DashboardNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
}

export function DashboardLayout({
  roleLabel,
  navItems,
  activeTab,
  onTabChange,
  children,
}: DashboardLayoutProps) {
  const { currentUser, signOut, navigate } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!currentUser) return null;

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div className="space-y-6">
        {/* User Summary */}
        <div className="flex items-center gap-3 pb-4 border-b border-stone-200 dark:border-stone-800/80">
          {currentUser.image ? (
            <img
              src={currentUser.image}
              alt={currentUser.name}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-stone-300 dark:border-stone-700 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-[#EA6428] text-white font-bold flex items-center justify-center uppercase shrink-0">
              {currentUser.name.charAt(0)}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1B1918] dark:text-white truncate">
              {currentUser.name}
            </p>
            <p className="text-xs text-[#EA6428] font-medium capitalize truncate">
              {roleLabel}
              {currentUser.role === 'vendor' ? ` · ${currentUser.subscriptionPlan}` : ''}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#EA6428] text-white shadow-sm'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-[#221D1A]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Actions */}
      <div className="pt-4 border-t border-stone-200 dark:border-stone-800/80 space-y-1.5">
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-[#221D1A] transition-colors"
        >
          <PizzaHubStamp className="w-5 h-5" />
          <span>Browse Public Menu</span>
        </button>
        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[calc(100vh-4rem)] flex transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] transition-colors">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[80vw] bg-white dark:bg-[#191513] h-full z-10 shadow-xl border-r border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-[#1B1918] dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Mobile Sidebar Trigger */}
          <div className="lg:hidden flex items-center justify-between gap-4 pb-2 border-b border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] text-xs font-semibold text-[#1B1918] dark:text-white"
            >
              <Menu className="w-4 h-4 text-[#EA6428]" />
              Dashboard Menu
            </button>
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              {roleLabel}
            </span>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}

export function ProfileSettingsPanel() {
  const { currentUser, updateProfile, uploadImage, addToast } = useApp();
  const [name, setName] = useState(currentUser?.name || '');
  const [businessName, setBusinessName] = useState(currentUser?.businessName || '');
  const [image, setImage] = useState(currentUser?.image || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(currentUser?.name || '');
    setBusinessName(currentUser?.businessName || '');
    setImage(currentUser?.image || '');
  }, [currentUser?.id, currentUser?.name, currentUser?.businessName, currentUser?.image]);

  if (!currentUser) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const res = await uploadImage(file);
    setUploading(false);
    if (!res.ok || !res.url) {
      addToast({ type: 'error', title: 'Upload failed', description: res.error });
      return;
    }
    setImage(res.url);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const res = await updateProfile({
      name,
      image,
      businessName: currentUser.role === 'vendor' ? businessName : undefined,
    });
    setSaving(false);
    if (!res.ok) {
      addToast({ type: 'error', title: 'Update failed', description: res.error });
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-6 sm:p-8 max-w-2xl space-y-6 shadow-sm">
      <div className="flex items-center gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
        <Settings className="w-5 h-5 text-[#EA6428]" />
        <div>
          <h2 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
            Profile Settings
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Update your display details and profile photo.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex items-center gap-4">
          {image ? (
            <img
              src={image}
              alt={name}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-stone-300 dark:border-stone-700"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#EA6428] text-white font-bold text-xl flex items-center justify-center uppercase">
              {name.charAt(0) || 'P'}
            </div>
          )}
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-[#EA6428] transition-colors">
            <Upload className="w-4 h-4 text-[#EA6428]" />
            {uploading ? 'Uploading...' : 'Upload New Avatar'}
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] focus:outline-none focus:border-[#EA6428]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
              Email (Read-Only)
            </label>
            <input
              type="email"
              disabled
              value={currentUser.email}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-[#120F0D]/50 text-sm text-stone-500 cursor-not-allowed"
            />
          </div>
        </div>

        {currentUser.role === 'vendor' && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
              Restaurant / Business Name
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] focus:outline-none focus:border-[#EA6428]"
            />
          </div>
        )}

        {currentUser.role !== 'customer' && (
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D]">
              <span className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Account Role
              </span>
              <span className="text-sm font-semibold capitalize text-[#1B1918] dark:text-white">
                {currentUser.role}
              </span>
            </div>
            <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D]">
              <span className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Subscription Status
              </span>
              <span className="text-sm font-semibold capitalize text-[#EA6428]">
                {currentUser.subscriptionPlan}
              </span>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving || uploading}
          className="px-6 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>
    </div>
  );
}
