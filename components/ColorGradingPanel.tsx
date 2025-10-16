import React, { useState, useRef } from 'react';
import { type ColorGradingOptions } from '../types';

interface ColorGradingPanelProps {
  onImageUpload: (file: File) => void;
  onGenerate: (options: ColorGradingOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  limitReached: boolean;
}

const initialOptions: ColorGradingOptions = {
    category: 'All',
    removeBlemishes: false,
    neutralizeColorCast: false,
    evenSkinTone: false,
    removeForeheadWrinkles: false,
    removeEyeWrinkles: false,
    removeEyeBags: false,
    removeNasalWrinkles: false,
    removeNeckWrinkles: false,
    smoothDewySkin: false,
    whitenAndBrightenSkin: false,
    removeDoubleChin: false,
};

const FeatureToggle: React.FC<{ label: string; checked: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; }> = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between w-full p-3 bg-gray-700 rounded-md cursor-pointer hover:bg-gray-600/70 transition-colors">
    <span className="text-gray-300 text-sm">{label}</span>
    <div className="relative">
      <input type="checkbox" className="sr-only peer" checked={checked} onChange={onChange} />
      <div className="w-10 h-6 rounded-full bg-gray-500 peer-checked:bg-blue-600 transition-colors"></div>
      <div className="absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform peer-checked:translate-x-full"></div>
    </div>
  </label>
);

const categories: { id: ColorGradingOptions['category']; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Nam', label: 'Nam' },
  { id: 'Nữ', label: 'Nữ' },
  { id: 'Baby', label: 'Baby' },
  { id: 'Già', label: 'Già' },
];

const features: { key: keyof ColorGradingOptions, label: string }[] = [
    { key: 'removeBlemishes', label: 'Loại bỏ khuyết điểm (Mặt + Cơ Thể)' },
    { key: 'neutralizeColorCast', label: 'Trung hòa màu da (Mặt)' },
    { key: 'evenSkinTone', label: 'Đều màu da (Mặt)' },
    { key: 'removeForeheadWrinkles', label: 'Loại bỏ nếp nhăn trán' },
    { key: 'removeEyeWrinkles', label: 'Loại bỏ nếp nhăn mắt' },
    { key: 'removeEyeBags', label: 'Loại bỏ bọng mắt' },
    { key: 'removeNasalWrinkles', label: 'Loại bỏ nếp nhăn mũi' },
    { key: 'removeNeckWrinkles', label: 'Loại bỏ nếp nhăn cổ' },
    { key: 'smoothDewySkin', label: 'Làm mịn da ẩm' },
    { key: 'whitenAndBrightenSkin', label: 'Làm trắng và sáng da' },
    { key: 'removeDoubleChin', label: 'Loại bỏ cằm đôi' },
];


const ColorGradingPanel: React.FC<ColorGradingPanelProps> = ({ onImageUpload, onGenerate, isLoading, originalImage, limitReached }) => {
    const [options, setOptions] = useState<ColorGradingOptions>(initialOptions);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleOptionChange = <K extends keyof ColorGradingOptions>(key: K, value: ColorGradingOptions[K]) => {
        setOptions(prev => ({ ...prev, [key]: value }));
    };
    
    const handleCheckboxChange = (key: keyof ColorGradingOptions, checked: boolean) => {
        setOptions(prev => ({...prev, [key]: checked}));
    }

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            onImageUpload(event.target.files[0]);
        }
    };
  
    const handleUploadClick = () => fileInputRef.current?.click();

    return (
        <aside className="w-[360px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
            <div className="p-4">
                <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center mb-4 overflow-hidden border-2 border-dashed border-gray-600">
                {originalImage ? (
                    <img src={originalImage} alt="Uploaded preview" className="object-cover h-full w-full" />
                ) : (
                    <p className="text-gray-400">Xem trước ảnh</p>
                )}
                </div>
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
                Tải ảnh lên
                </button>
            </div>

            <div className="flex-1 p-4 pt-0 space-y-4 text-sm">
                <div className="flex justify-between items-center">
                    <h2 className="text-white font-semibold">Làm ảnh chân dung</h2>
                    <button
                        onClick={() => setOptions(initialOptions)}
                        className="text-xs text-gray-400 hover:text-white hover:bg-gray-700 px-2 py-1 rounded-md transition-colors"
                    >
                        Reset
                    </button>
                </div>
                
                <div className="p-4 bg-[#2d3038] rounded-lg space-y-4">
                    {/* Category Selector */}
                    <div className="flex bg-gray-800 p-1 rounded-lg">
                        {categories.map(cat => (
                            <button
                            key={cat.id}
                            onClick={() => handleOptionChange('category', cat.id)}
                            className={`flex-1 px-2 py-1.5 text-xs font-semibold rounded-md transition-colors ${options.category === cat.id ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                            >
                            {cat.label}
                            </button>
                        ))}
                    </div>
                    
                    {/* Feature Toggles */}
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                        {features.map(feature => (
                           <FeatureToggle 
                             key={feature.key}
                             label={feature.label}
                             checked={!!options[feature.key]}
                             onChange={(e) => handleCheckboxChange(feature.key as any, e.target.checked)}
                           />
                        ))}
                    </div>
                </div>
            </div>
            <div className="p-4 mt-auto border-t border-gray-700">
                <button
                    onClick={() => onGenerate(options)}
                    disabled={isLoading || !originalImage || limitReached}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
                >
                {isLoading ? 'Đang xử lý...' : limitReached ? 'Đã đạt giới hạn' : 'Áp dụng chỉnh sửa'}
                </button>
            </div>
        </aside>
    );
};

export default ColorGradingPanel;
