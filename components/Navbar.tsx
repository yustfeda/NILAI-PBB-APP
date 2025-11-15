import React from 'react';
import type { AppView } from '../types';

interface NavbarProps {
  activeView: AppView;
  setActiveView: (view: AppView) => void;
}

const NavButton: React.FC<{
  label: string;
  view: AppView;
  activeView: AppView;
  onClick: (view: AppView) => void;
}> = ({ label, view, activeView, onClick }) => {
  const isActive = activeView === view;
  return (
    <button
      onClick={() => onClick(view)}
      className={`px-3 py-2 text-sm md:text-base font-medium rounded-md transition-colors duration-200 ${
        isActive
          ? 'bg-blue-600 text-white'
          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
      }`}
    >
      {label}
    </button>
  );
};

const Navbar: React.FC<NavbarProps> = ({ activeView, setActiveView }) => {
  return (
    <nav className="hidden md:flex items-center space-x-2 md:space-x-4">
      <NavButton label="Kelola Peserta" view="participants" activeView={activeView} onClick={setActiveView} />
      <NavButton label="Kelola Juri" view="judges" activeView={activeView} onClick={setActiveView} />
      <NavButton label="Penilaian" view="scoring" activeView={activeView} onClick={setActiveView} />
      <NavButton label="Format Penilaian" view="score-management" activeView={activeView} onClick={setActiveView} />
      <NavButton label="Rekap Nilai" view="ranking" activeView={activeView} onClick={setActiveView} />
    </nav>
  );
};

export default Navbar;