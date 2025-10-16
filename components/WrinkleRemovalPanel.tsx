import React, { useState, useRef } from 'react';
import { type WrinkleRemovalOptions } from '../types';

interface WrinkleRemovalPanelProps {
  onImageUpload: (file: File) => void;
  onGenerate: (options: WrinkleRemovalOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  limitReached: boolean;
}

const WrinkleRemovalPanel: React.FC<WrinkleRemovalPanelProps> = ({ onImageUpload, onGenerate, isLoading, originalImage, limitReached }) => {
  const [options, setOptions] = useState<WrinkleRemovalOptions>({
    brightness: 50, // 50 is neutral
    blemishRemoval: 50,
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOptionChange = <K extends keyof WrinkleRemovalOptions>(key: K, value: WrinkleRemovalOptions[K]) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onImageUpload(event.target.files[0]);
    }
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleGenerateClick = () => {
    onGenerate(options);
  }

  return (
    <aside className="w-[360px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
      <div className="p-4">
        <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center mb-4 overflow-hidden">
          {originalImage ? (
            <img src={originalImage} alt="Uploaded preview" className="object-contain h-full w-full" />
          ) : (
            <p className="text-gray-400">Image Preview</p>
          )}
        </div>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
          Tải ảnh lên
        </button>
      </div>

      <div className="flex-1 p-4 space-y-6 text-sm">
        <h2 className="text-white font-semibold">2. Tùy chỉnh làm đẹp</h2>
        
        <div className="space-y-6 p-4 bg-gray-800/50 rounded-md">
            <div>
                <label className="block mb-2 text-gray-400 flex justify-between">
                    <span>Độ sáng</span>
                    <span>{options.brightness - 50}</span>
                </label>
                <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={options.brightness} 
                    onChange={e => handleOptionChange('brightness', parseInt(e.target.value, 10))} 
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" 
                />
            </div>
            <div>
                <label className="block mb-2 text-gray-400 flex justify-between">
                    <span>Mức độ cà mụn & xóa nhăn</span>
                    <span>{options.blemishRemoval}%</span>
                </label>
                <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={options.blemishRemoval} 
                    onChange={e => handleOptionChange('blemishRemoval', parseInt(e.target.value, 10))} 
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" 
                />
            </div>
        </div>
      </div>
      <div className="p-4 mt-auto border-t border-gray-700">
        <button
          onClick={handleGenerateClick}
          disabled={isLoading || !originalImage || limitReached}
          className="w-full bg-pink-600 hover:bg-pink-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
        >
          {isLoading ? 'Đang xử lý...' : limitReached ? 'Đã đạt giới hạn' : 'Xóa nếp nhăn & Cà mụn'}
        </button>
      </div>
    </aside>
  );
};

export default WrinkleRemovalPanel;
