import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  LogOut,
  User as UserIcon,
  Shield,
  ChevronDown,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  onToggleSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 shadow-xs">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 md:hidden focus:outline-none"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-600 bg-primary-50 px-2.5 py-1 rounded-md border border-primary-100 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            Administrative Portal
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Administrator profile dropdown */}
        <div ref={menuRef} className="relative pl-3 border-l border-gray-200">
          <button
            type="button"
            onClick={() => setMenuOpen(prev => !prev)}
            className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-gray-100 transition focus:outline-none"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
              <UserIcon className="w-4 h-4 text-slate-600" />
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-gray-900 leading-tight">
                {user?.displayName || user?.email?.split('@')[0] || 'Syndicate Admin'}
              </div>
              <div className="text-[11px] text-gray-500 font-mono">
                {user?.email}
              </div>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-48 bg-white rounded-xl border border-gray-200 shadow-lg py-1.5 z-50"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/change-password');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-slate-50 hover:text-primary-600 transition text-left"
              >
                <KeyRound className="w-4 h-4" />
                Change Password
              </button>
            </div>
          )}
        </div>

        {/* Logout button */}
        <button
          onClick={() => logout()}
          className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-rose-200 transition"
          title="Sign out of Syndicate Administration"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};
