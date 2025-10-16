import React, { useState, useRef, useMemo } from 'react';
import { type RestorationOptions, type RestorationModes } from '../types';

interface PhotoRestorationPanelProps {
  onImageUpload: (file: File) => void;
  onRestore: (options: RestorationOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  limitReached: boolean;
}

const Checkbox: React.FC<{ id: string; label: string; checked: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; isMain?: boolean; }> = ({ id, label, checked, onChange, isMain = false }) => (
    <div className="flex items-center">
        <input
            id={id}
            name={id}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            className={`h-4 w-4 rounded text-teal-500 border-gray-500 focus:ring-teal-400 bg-gray-700 ${isMain ? 'h-5 w-5' : ''}`}
        />
        <label htmlFor={id} className={`ml-3 block text-sm ${isMain ? 'text-white font-semibold' : 'text-gray-300'}`}>
            {label}
        </label>
    </div>
);


const PhotoRestorationPanel: React.FC<PhotoRestorationPanelProps> = ({ onImageUpload, onRestore, isLoading, originalImage, limitReached }) => {
  const [prompt, setPrompt] = useState('');
  const [modes, setModes] = useState<RestorationModes>({
      colorize: false,
      removeScratches: true,
      sharpen: true,
      restoreColors: false,
  });
  const [quality, setQuality] = useState(75);
  const [isStudioMode, setIsStudioMode] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleModeChange = (mode: keyof RestorationModes, isChecked: boolean) => {
    setModes(prev => ({ ...prev, [mode]: isChecked }));
  };

  const isFullRestoration = useMemo(() => 
    modes.colorize && modes.removeScratches && modes.sharpen && modes.restoreColors,
    [modes]
  );

  const handleFullRestorationToggle = (isChecked: boolean) => {
    setModes({
        colorize: isChecked,
        removeScratches: isChecked,
        sharpen: isChecked,
        restoreColors: isChecked,
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onImageUpload(event.target.files[0]);
    }
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleRestoreClick = () => {
    onRestore({ prompt, modes, quality, isStudioMode });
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
          Tải ảnh cũ lên
        </button>
      </div>

      <div className="flex-1 p-4 space-y-6 text-sm">
        <h2 className="text-white font-semibold">2. Tùy chỉnh phục hồi</h2>

        <div>
            <label className="block mb-3 text-gray-400">Chế độ phục chế</label>
            <div className="space-y-4 p-4 bg-gray-800/50 rounded-md">
                <div className="flex items-center justify-between p-3 bg-amber-800/30 rounded-lg border border-amber-600/50">
                    <div className="flex flex-col">
                        <label htmlFor="studio-mode" className="font-semibold text-amber-300 cursor-pointer">
                            Chế độ Chuyên Gia (Studio)
                        </label>
                        <p className="text-xs text-amber-400/80 mt-1">Sử dụng AI cao cấp cho chất lượng ảnh chuyên nghiệp.</p>
                    </div>
                    <label htmlFor="studio-mode" className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            id="studio-mode"
                            className="sr-only peer"
                            checked={isStudioMode}
                            onChange={e => setIsStudioMode(e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-amber-400 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                    </label>
                </div>
                
                {!isStudioMode && (
                 <>
                    <hr className="border-gray-700/50"/>
                    <div className="space-y-3">
                        <Checkbox 
                            id="full-restoration" 
                            label="Phục chế toàn diện" 
                            checked={isFullRestoration} 
                            onChange={e => handleFullRestorationToggle(e.target.checked)} 
                            isMain
                        />
                        <div className="space-y-3 pl-7">
                            <Checkbox id="colorize" label="Tô màu cho ảnh đen trắng" checked={modes.colorize} onChange={e => handleModeChange('colorize', e.target.checked)} />
                            <Checkbox id="removeScratches" label="Xóa vết xước, gãy nếp" checked={modes.removeScratches} onChange={e => handleModeChange('removeScratches', e.target.checked)} />
                            <Checkbox id="sharpen" label="Làm rõ chi tiết mờ" checked={modes.sharpen} onChange={e => handleModeChange('sharpen', e.target.checked)} />
                            
                            {modes.sharpen && (
                                <div className="pl-7 pt-2 pb-1">
                                    <label className="block mb-2 text-gray-400 text-xs flex justify-between">
                                        <span>Chất lượng ảnh</span>
                                        <span>{quality}%</span>
                                    </label>
                                    <input 
                                        type="range" 
                                        min="0" 
                                        max="100" 
                                        value={quality} 
                                        onChange={e => setQuality(parseInt(e.target.value, 10))} 
                                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" 
                                    />
                                </div>
                            )}
                            <Checkbox id="restoreColors" label="Hồi phục màu phai" checked={modes.restoreColors} onChange={e => handleModeChange('restoreColors', e.target.checked)} />
                        </div>
                    </div>
                 </>
                )}
            </div>
        </div>
        
        <div>
            <label className="block mb-2 text-gray-400">Yêu cầu riêng (Tùy chọn)</label>
            <textarea 
              value={prompt} 
              onChange={(e) => setPrompt(e.target.value)} 
              placeholder="Ví dụ: Giữ phong cách vintage, làm sáng da mặt..." 
              className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-teal-500 focus:border-teal-500" 
              rows={3} />
        </div>

      </div>
      <div className="p-4 mt-auto border-t border-gray-700">
        <button
          onClick={handleRestoreClick}
          disabled={isLoading || !originalImage || limitReached}
          className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
        >
          {isLoading ? 'Đang phục hồi...' : limitReached ? 'Đã đạt giới hạn' : 'Phục Hồi Ảnh'}
        </button>
      </div>
    </aside>
  );
};

export default PhotoRestorationPanel;
