import React from 'react';
import { Mic, Search } from 'lucide-react';

export interface QrSearchBarProps {
  value: string;
  onChange: (next: string) => void;
  onMicClick?: () => void;
}

export const QrSearchBar: React.FC<QrSearchBarProps> = ({ value, onChange, onMicClick }) => (
  <div className="px-4 pb-4">
    <div className="flex items-center bg-[#F2F2F2] rounded-2xl px-4 py-3 border border-transparent focus-within:border-[#EA6A32]/40 focus-within:bg-white transition">
      <Search className="w-4 h-4 text-[#8E8E93] shrink-0 mr-2.5" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search..."
        className="flex-1 bg-transparent text-sm text-[#1A1A1A] placeholder:text-[#8E8E93] focus:outline-none"
      />
      <span className="h-4 w-px bg-[#DCDCDC] mx-2.5 shrink-0" />
      <button
        type="button"
        onClick={onMicClick}
        aria-label="Voice search"
        className="text-[#8E8E93] hover:text-[#1A1A1A] cursor-pointer shrink-0"
      >
        <Mic className="w-4 h-4" />
      </button>
    </div>
  </div>
);
