import React, { useState, useRef, ReactNode } from 'react';
import { type AdvancedRestorationOptions } from '../types';

interface AdvancedRestorationPanelProps {
  onImageUpload: (file: File) => void;
  onRestore: (options: AdvancedRestorationOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
}

const initialOptions: AdvancedRestorationOptions = {
    colorize: false,
    adhereToFace: true,
    highQuality: true,
    sharpenWrinkles: false,
    redrawHair: true,
    isVietnamese: true,
    sharpenBackground: false,
    redrawClothing: false,
    gender: 'Không xác định',
    age: 'Mặc định',
    expression: 'Mặc định',
    headTurn: 'Mặc định',
    headTilt: 'Mặc định',
    gaze: 'Mặc định',
    customFramePrompt: '',
};

const TabButton: React.FC<{ text: string; active: boolean; onClick: () => void, disabled?: boolean }> = ({ text, active, onClick, disabled }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`flex-1 py-3 px-2 text-sm font-semibold transition-colors focus:outline-none ${
            active ? 'bg-[#2d3038] text-white' : 'bg-transparent text-gray-400 hover:bg-gray-700/50'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
        {text}
    </button>
);

const Checkbox: React.FC<{ id: string; label: string; checked: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; }> = ({ id, label, checked, onChange }) => (
    <label htmlFor={id} className="flex items-center space-x-3 cursor-pointer">
        <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            className="h-4 w-4 rounded text-blue-500 border-gray-500 focus:ring-blue-400 bg-gray-700"
        />
        <span className="text-gray-300 text-sm">{label}</span>
    </label>
);

const AccordionItem: React.FC<{ title: string; children: ReactNode; isOpen: boolean; onToggle: () => void; }> = ({ title, children, isOpen, onToggle }) => (
    <div className="border-b border-gray-700 last:border-b-0">
        <button type="button" onClick={onToggle} className="flex items-center justify-between w-full p-4 font-medium text-left text-gray-300 hover:bg-gray-700/50 transition-colors" aria-expanded={isOpen}>
            <span>{title}</span>
            <svg className={`w-3 h-3 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 10 6">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5 5 1 1 5"/>
            </svg>
        </button>
        <div className={`grid overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className="overflow-hidden">
                <div className="p-4 pt-0">{children}</div>
            </div>
        </div>
    </div>
);

const AdvancedRestorationPanel: React.FC<AdvancedRestorationPanelProps> = ({ onImageUpload, onRestore, isLoading, originalImage }) => {
    const [options, setOptions] = useState<AdvancedRestorationOptions>(initialOptions);
    const [activeTab, setActiveTab] = useState('single');
    const [openAccordion, setOpenAccordion] = useState<string | null>('restoration');
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const handleOptionChange = <K extends keyof AdvancedRestorationOptions>(key: K, value: AdvancedRestorationOptions[K]) => {
        setOptions(prev => ({ ...prev, [key]: value }));
    };

    const handleCheckboxChange = (key: keyof AdvancedRestorationOptions, checked: boolean) => {
        setOptions(prev => ({...prev, [key]: checked}));
    }

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            onImageUpload(event.target.files[0]);
        }
    };
    
    const handleUploadClick = () => fileInputRef.current?.click();
    const handleRestoreClick = () => onRestore(options);
    const handleAccordionToggle = (id: string) => setOpenAccordion(prev => (prev === id ? null : id));

    return (
    <aside className="w-[380px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
        <div className="p-4">
            <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center mb-4 overflow-hidden">
            {originalImage ? (
                <img src={originalImage} alt="Uploaded" className="object-contain h-full w-full" />
            ) : (
                <p className="text-gray-400">Xem trước ảnh</p>
            )}
            </div>
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
            <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
            Tải ảnh lên
            </button>
        </div>

        <div className="bg-gray-800/50 mx-4 rounded-t-lg flex">
            <TabButton text="Phục chế đơn" active={activeTab === 'single'} onClick={() => setActiveTab('single')} />
            <TabButton text="Phục chế hàng loạt" active={activeTab === 'batch'} onClick={() => setActiveTab('batch')} disabled />
        </div>

        <div className="flex-1 px-4 space-y-6 text-sm overflow-y-auto">
            {activeTab === 'single' ? (
                 <div className="border border-gray-700 rounded-b-lg bg-[#2d3038] border-t-0">
                    <AccordionItem title="Tùy chọn phục hồi" isOpen={openAccordion === 'restoration'} onToggle={() => handleAccordionToggle('restoration')}>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                            <Checkbox id="colorize" label="Tô màu" checked={options.colorize} onChange={e => handleCheckboxChange('colorize', e.target.checked)} />
                            <Checkbox id="adhereToFace" label="Bám theo chi tiết mặt" checked={options.adhereToFace} onChange={e => handleCheckboxChange('adhereToFace', e.target.checked)} />
                            <Checkbox id="highQuality" label="Chất lượng cao" checked={options.highQuality} onChange={e => handleCheckboxChange('highQuality', e.target.checked)} />
                            <Checkbox id="sharpenWrinkles" label="Làm nét nếp nhăn" checked={options.sharpenWrinkles} onChange={e => handleCheckboxChange('sharpenWrinkles', e.target.checked)} />
                            <Checkbox id="redrawHair" label="Vẽ lại chi tiết tóc" checked={options.redrawHair} onChange={e => handleCheckboxChange('redrawHair', e.target.checked)} />
                            <Checkbox id="isVietnamese" label="Người Việt Nam" checked={options.isVietnamese} onChange={e => handleCheckboxChange('isVietnamese', e.target.checked)} />
                            <Checkbox id="sharpenBackground" label="Làm rõ nét hậu cảnh" checked={options.sharpenBackground} onChange={e => handleCheckboxChange('sharpenBackground', e.target.checked)} />
                            <Checkbox id="redrawClothing" label="Vẽ lại trang phục" checked={options.redrawClothing} onChange={e => handleCheckboxChange('redrawClothing', e.target.checked)} />
                        </div>
                    </AccordionItem>
                    <AccordionItem title="Giới tính & Độ tuổi" isOpen={openAccordion === 'subject'} onToggle={() => handleAccordionToggle('subject')}>
                        <div className="space-y-4">
                            <div>
                                <label className="block mb-2 text-gray-400 text-xs">Giới tính</label>
                                <select value={options.gender} onChange={e => handleOptionChange('gender', e.target.value as any)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white">
                                    <option>Không xác định</option>
                                    <option>Nam</option>
                                    <option>Nữ</option>
                                </select>
                            </div>
                             <div>
                                <label className="block mb-2 text-gray-400 text-xs">Độ tuổi</label>
                                <select value={options.age} onChange={e => handleOptionChange('age', e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white">
                                    {['Mặc định', '1-10', '10-20', '20-30', '30-40', '40-50', '50-60', '60-70', '70-80', '80-90'].map(age => <option key={age} value={age}>{age}</option>)}
                                </select>
                            </div>
                        </div>
                    </AccordionItem>
                     <AccordionItem title="Chỉnh sửa khuôn mặt" isOpen={openAccordion === 'face'} onToggle={() => handleAccordionToggle('face')}>
                         <div className="space-y-3">
                             <label className="block text-gray-400 text-xs">Biểu cảm</label>
                             <select value={options.expression} onChange={e => handleOptionChange('expression', e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white">
                                 {['Mặc định', 'Cười', 'Không cười'].map(o => <option key={o}>{o}</option>)}
                             </select>
                             <label className="block text-gray-400 text-xs">Hướng mặt</label>
                             <select value={options.headTurn} onChange={e => handleOptionChange('headTurn', e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white">
                                 {['Mặc định', 'Quay trái', 'Quay phải'].map(o => <option key={o}>{o}</option>)}
                             </select>
                              <label className="block text-gray-400 text-xs">Góc mặt</label>
                             <select value={options.headTilt} onChange={e => handleOptionChange('headTilt', e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white">
                                 {['Mặc định', 'Ngẩng lên', 'Cúi xuống'].map(o => <option key={o}>{o}</option>)}
                             </select>
                             <label className="block text-gray-400 text-xs">Hướng nhìn</label>
                             <select value={options.gaze} onChange={e => handleOptionChange('gaze', e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white">
                                 {['Mặc định', 'Nhìn thẳng', 'Nhìn trái', 'Nhìn phải', 'Nhìn lên', 'Nhìn xuống'].map(o => <option key={o}>{o}</option>)}
                             </select>
                         </div>
                     </AccordionItem>
                     <AccordionItem title="Yêu cầu nâng cao" isOpen={openAccordion === 'advanced'} onToggle={() => handleAccordionToggle('advanced')}>
                        <label className="block mb-2 text-gray-400 text-xs">Khung tùy chỉnh bằng mô tả AI</label>
                        <textarea
                            value={options.customFramePrompt}
                            onChange={(e) => handleOptionChange('customFramePrompt', e.target.value)}
                            placeholder="Ví dụ: một khung gỗ cổ điển với hoa văn tinh xảo"
                            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-blue-500 focus:border-blue-500"
                            rows={3}
                        />
                    </AccordionItem>
                 </div>
            ) : (
                <div className="flex items-center justify-center h-full bg-[#2d3038] rounded-b-lg border border-gray-700 border-t-0 p-6">
                    <p className="text-gray-500">Tính năng phục chế hàng loạt sẽ sớm ra mắt.</p>
                </div>
            )}
        </div>
        <div className="p-4 mt-auto border-t border-gray-700">
            <button
            onClick={handleRestoreClick}
            disabled={isLoading || !originalImage || activeTab === 'batch'}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
            >
            {isLoading ? 'Đang phục hồi...' : 'Phục Hồi Ảnh Nâng Cao'}
            </button>
        </div>
    </aside>
    );
};

export default AdvancedRestorationPanel;
