import React, { useState, useRef } from 'react';
import { type BatchColorGradingOptions, type BatchImage } from '../types';

interface BatchColorGradingPanelProps {
  onBatchImageUpload: (files: FileList) => void;
  onGenerateBatch: (options: BatchColorGradingOptions) => void;
  onRemoveBatchImage: (id: number) => void;
  isLoading: boolean;
  batchImages: BatchImage[];
  limitReached: boolean;
}

const initialOptions: BatchColorGradingOptions = {
    category: 'All',
    removeBlemishes: true,
    evenSkinTone: true,
    whitenAndBrightenSkin: true,
    smoothDewySkin: true,
    lightingCorrection: 'none',
    autoColorCorrect: true,
    // Defaults for less common options
    neutralizeColorCast: false,
    removeForeheadWrinkles: false,
    removeEyeWrinkles: false,
    removeEyeBags: false,
    removeNasalWrinkles: false,
    removeNeckWrinkles: false,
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

const categories: { id: BatchColorGradingOptions['category']; label: string }[] = [
  { id: 'All', label: 'All' }, { id: 'Nam', label: 'Nam' }, { id: 'Nữ', label: 'Nữ' }, { id: 'Baby', label: 'Baby' }, { id: 'Già', label: 'Già' },
];

const lightingOptions: { id: BatchColorGradingOptions['lightingCorrection']; label: string }[] = [
    { id: 'none', label: 'Không sửa'},
    { id: 'fixOverexposure', label: 'Sửa cháy sáng' },
    { id: 'fixBacklight', label: 'Sửa ngược sáng' },
    { id: 'fixUnderexposure', label: 'Sửa ảnh tối' },
]

const features: { key: keyof BatchColorGradingOptions, label: string }[] = [
    { key: 'removeBlemishes', label: 'Loại bỏ khuyết điểm (Mặt + Cơ Thể)' },
    { key: 'evenSkinTone', label: 'Đều màu da (Mặt)' },
    { key: 'whitenAndBrightenSkin', label: 'Làm trắng và sáng da' },
    { key: 'smoothDewySkin', label: 'Làm mịn da ẩm' },
    { key: 'neutralizeColorCast', label: 'Trung hòa màu da (Mặt)' },
    { key: 'removeForeheadWrinkles', label: 'Loại bỏ nếp nhăn trán' },
    { key: 'removeEyeWrinkles', label: 'Loại bỏ nếp nhăn mắt' },
    { key: 'removeEyeBags', label: 'Loại bỏ bọng mắt' },
    { key: 'removeNasalWrinkles', label: 'Loại bỏ nếp nhăn mũi' },
    { key: 'removeNeckWrinkles', label: 'Loại bỏ nếp nhăn cổ' },
    { key: 'removeDoubleChin', label: 'Loại bỏ cằm đôi' },
];

const BatchColorGradingPanel: React.FC<BatchColorGradingPanelProps> = ({ onBatchImageUpload, onGenerateBatch, onRemoveBatchImage, isLoading, batchImages, limitReached }) => {
    const [options, setOptions] = useState<BatchColorGradingOptions>(initialOptions);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [showAllFeatures, setShowAllFeatures] = useState(false);

    const handleOptionChange = <K extends keyof BatchColorGradingOptions>(key: K, value: BatchColorGradingOptions[K]) => {
        setOptions(prev => ({ ...prev, [key]: value }));
    };
    
    const handleCheckboxChange = (key: keyof BatchColorGradingOptions, checked: boolean) => {
        setOptions(prev => ({...prev, [key]: checked}));
    }

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            onBatchImageUpload(event.target.files);
        }
    };
  
    const handleUploadClick = () => fileInputRef.current?.click();
    const imagesToProcessCount = batchImages.filter(img => !img.edited).length;

    return (
        <aside className="w-[360px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
            <div className="p-4">
                <h2 className="text-white font-semibold mb-2">1. Tải ảnh lên (hàng loạt)</h2>
                <div className="h-48 w-full bg-gray-700 rounded-md flex flex-col p-2 mb-4 border-2 border-dashed border-gray-600">
                {batchImages.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2 overflow-y-auto">
                    {batchImages.map(image => (
                        <div key={image.id} className="relative group aspect-square">
                        <img src={image.original} alt="Uploaded preview" className="object-cover h-full w-full rounded" />
                        <button onClick={() => onRemoveBatchImage(image.id)} className="absolute top-0 right-0 bg-red-600 text-white rounded-full w-4 h-4 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">&times;</button>
                        </div>
                    ))}
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                    <p className="text-gray-400 text-center text-sm">Tải lên nhiều ảnh để làm đẹp và chỉnh màu cùng lúc.</p>
                    </div>
                )}
                </div>
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />
                <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
                Tải ảnh lên
                </button>
            </div>

            <div className="flex-1 p-4 pt-0 space-y-4 text-sm">
                <div className="flex justify-between items-center">
                    <h2 className="text-white font-semibold">2. Tùy chỉnh hàng loạt</h2>
                    <button onClick={() => setOptions(initialOptions)} className="text-xs text-gray-400 hover:text-white hover:bg-gray-700 px-2 py-1 rounded-md transition-colors">
                        Reset
                    </button>
                </div>
                
                <div className="p-4 bg-[#2d3038] rounded-lg space-y-4">
                     <div>
                        <h3 className="text-sm font-semibold text-white mb-2 text-center">Đối tượng</h3>
                        <div className="flex bg-gray-800 p-1 rounded-lg">
                            {categories.map(cat => (
                                <button key={cat.id} onClick={() => handleOptionChange('category', cat.id)} className={`flex-1 px-2 py-1.5 text-xs font-semibold rounded-md transition-colors ${options.category === cat.id ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}>
                                {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-white mb-2 text-center">Chỉnh sửa ánh sáng & màu sắc</h3>
                        <div className="space-y-2">
                             <div className="grid grid-cols-2 gap-2">
                                {lightingOptions.map(opt => (
                                    <button key={opt.id} onClick={() => handleOptionChange('lightingCorrection', opt.id)} className={`px-3 py-2 text-xs rounded-md transition-colors ${options.lightingCorrection === opt.id ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}`}>
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                            <FeatureToggle label="Tự động chỉnh màu" checked={options.autoColorCorrect} onChange={(e) => handleCheckboxChange('autoColorCorrect', e.target.checked)} />
                        </div>
                    </div>

                     <div>
                        <h3 className="text-sm font-semibold text-white mb-2 text-center">Tùy chọn làm đẹp</h3>
                        <div className="space-y-2">
                            {features.slice(0, 4).map(feature => (
                               <FeatureToggle key={feature.key} label={feature.label} checked={!!options[feature.key]} onChange={(e) => handleCheckboxChange(feature.key as any, e.target.checked)} />
                            ))}
                            {showAllFeatures && features.slice(4).map(feature => (
                               <FeatureToggle key={feature.key} label={feature.label} checked={!!options[feature.key]} onChange={(e) => handleCheckboxChange(feature.key as any, e.target.checked)} />
                            ))}
                        </div>
                         <button onClick={() => setShowAllFeatures(!showAllFeatures)} className="text-xs text-blue-400 hover:text-blue-300 mt-3 w-full text-center">
                            {showAllFeatures ? 'Ẩn bớt tùy chọn' : 'Hiển thị tất cả 11 tùy chọn'}
                        </button>
                    </div>
                </div>
            </div>
            <div className="p-4 mt-auto border-t border-gray-700">
                <button
                    onClick={() => onGenerateBatch(options)}
                    disabled={isLoading || imagesToProcessCount === 0 || limitReached}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
                >
                {isLoading ? 'Đang xử lý...' : limitReached ? 'Đã đạt giới hạn' : `Áp dụng cho ${imagesToProcessCount} ảnh`}
                </button>
            </div>
        </aside>
    );
};

export default BatchColorGradingPanel;