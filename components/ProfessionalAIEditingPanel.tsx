import React, { useRef, useState, ReactNode } from 'react';
import { type ProfessionalAIEditingOptions } from '../types';

interface ProfessionalAIEditingPanelProps {
  onImageUpload: (file: File) => void;
  originalImage: string | null;
  onGenerate: (options: ProfessionalAIEditingOptions) => void;
  isLoading: boolean;
  limitReached: boolean;
}

const initialOptions: ProfessionalAIEditingOptions = {
    blemishRemoval: 0,
    wrinkleRemoval: 0,
    skinTone: 'none',
    faceWidth: 0,
    jawline: 0,
    sharpenEyes: false,
    removeGlassGlare: false,
    whitenTeeth: false,
    addSmile: false,
    makeupStyle: 'none',
    hairColor: '',
    waistSlimness: 0,
    hipWidth: 0,
    armSlimness: 0,
    legSlimness: 0,
    backgroundAction: 'none',
    backgroundDescription: '',
    addShadow: false,
};

const AccordionItem: React.FC<{ title: string; children: ReactNode; isOpen: boolean; onToggle: () => void; }> = ({ title, children, isOpen, onToggle }) => (
    <div className="border-b border-gray-700 last:border-b-0">
        <button
            type="button"
            onClick={onToggle}
            className="flex items-center justify-between w-full p-4 font-medium text-left text-gray-300 hover:bg-gray-700/50 transition-colors"
            aria-expanded={isOpen}
        >
            <span className="font-semibold">{title}</span>
            <svg
                className={`w-3 h-3 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 10 6"
            >
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5 5 1 1 5"/>
            </svg>
        </button>
        <div className={`grid overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className="overflow-hidden">
                <div className="p-4 pt-0 text-gray-400 text-sm space-y-4">
                    {children}
                </div>
            </div>
        </div>
    </div>
);

const Slider: React.FC<{ label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; displayValue?: string | number }> = 
    ({ label, value, onChange, min = 0, max = 100, displayValue }) => (
    <div>
        <label className="block mb-2 text-gray-400 flex justify-between text-xs">
            <span>{label}</span>
            <span>{displayValue ?? value}%</span>
        </label>
        <input type="range" min={min} max={max} value={value} onChange={e => onChange(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
    </div>
);

const Toggle: React.FC<{ label: string; checked: boolean; onChange: (c: boolean) => void; }> = ({ label, checked, onChange }) => (
    <label className="flex items-center justify-between w-full p-3 bg-gray-800/50 rounded-md cursor-pointer hover:bg-gray-700/50 transition-colors">
        <span className="text-gray-300 text-sm">{label}</span>
        <div className="relative">
            <input type="checkbox" className="sr-only peer" checked={checked} onChange={e => onChange(e.target.checked)} />
            <div className="w-10 h-6 rounded-full bg-gray-500 peer-checked:bg-blue-600 transition-colors"></div>
            <div className="absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform peer-checked:translate-x-full"></div>
        </div>
    </label>
);

const OptionButton: React.FC<{ text: string; active: boolean; onClick: () => void }> = ({ text, active, onClick }) => (
  <button onClick={onClick} className={`px-3 py-2 text-xs rounded-md transition-colors w-full ${active ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}`}>
    {text}
  </button>
);


const ProfessionalAIEditingPanel: React.FC<ProfessionalAIEditingPanelProps> = ({ onImageUpload, originalImage, onGenerate, isLoading, limitReached }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [openAccordion, setOpenAccordion] = useState<string | null>('skin');
  const [options, setOptions] = useState<ProfessionalAIEditingOptions>(initialOptions);
  
  const handleOptionChange = <K extends keyof ProfessionalAIEditingOptions>(key: K, value: ProfessionalAIEditingOptions[K]) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onImageUpload(event.target.files[0]);
    }
  };

  const handleUploadClick = () => fileInputRef.current?.click();
  const handleAccordionToggle = (accordionId: string) => setOpenAccordion(prev => prev === accordionId ? null : accordionId);

  return (
    <aside className="w-[360px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
      <div className="p-4">
        <h2 className="text-white font-semibold text-center text-lg mb-2">Chỉnh Sửa AI Chuyên Nghiệp</h2>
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

      <div className="flex-1 p-4 pt-0 space-y-2 text-sm">
        <div className="border border-gray-700 rounded-lg bg-[#2d3038]">
            <AccordionItem title="Chỉnh sửa da bằng AI" isOpen={openAccordion === 'skin'} onToggle={() => handleAccordionToggle('skin')}>
                 <div className="space-y-4">
                    <Slider label="Tẩy vết bẩn" value={options.blemishRemoval} onChange={v => handleOptionChange('blemishRemoval', v)} />
                    <Slider label="Xóa nếp nhăn" value={options.wrinkleRemoval} onChange={v => handleOptionChange('wrinkleRemoval', v)} />
                    <div className="grid grid-cols-3 gap-2">
                        <OptionButton text="Giữ nguyên" active={options.skinTone === 'none'} onClick={() => handleOptionChange('skinTone', 'none')} />
                        <OptionButton text="Làm đều màu" active={options.skinTone === 'evenOut'} onClick={() => handleOptionChange('skinTone', 'evenOut')} />
                        <OptionButton text="Giảm bóng" active={options.skinTone === 'reduceShine'} onClick={() => handleOptionChange('skinTone', 'reduceShine')} />
                    </div>
                </div>
            </AccordionItem>
            <AccordionItem title="Tạo đường nét khuôn mặt" isOpen={openAccordion === 'faceContour'} onToggle={() => handleAccordionToggle('faceContour')}>
                <div className="space-y-4">
                    <Slider label="Chiều rộng khuôn mặt" value={options.faceWidth} onChange={v => handleOptionChange('faceWidth', v)} min={-50} max={50} displayValue={options.faceWidth} />
                    <Slider label="Đường viền hàm" value={options.jawline} onChange={v => handleOptionChange('jawline', v)} min={-50} max={50} displayValue={options.jawline} />
                    <div className="space-y-2">
                        <Toggle label="Làm sắc nét mắt" checked={options.sharpenEyes} onChange={c => handleOptionChange('sharpenEyes', c)} />
                        <Toggle label="Loại bỏ chói kính" checked={options.removeGlassGlare} onChange={c => handleOptionChange('removeGlassGlare', c)} />
                        <Toggle label="Làm trắng răng" checked={options.whitenTeeth} onChange={c => handleOptionChange('whitenTeeth', c)} />
                        <Toggle label="Thêm nụ cười" checked={options.addSmile} onChange={c => handleOptionChange('addSmile', c)} />
                    </div>
                </div>
            </AccordionItem>
            <AccordionItem title="Tóc và trang điểm" isOpen={openAccordion === 'makeup'} onToggle={() => handleAccordionToggle('makeup')}>
                <div className="space-y-4">
                    <div>
                        <label className="block text-gray-400 text-xs mb-2">Phong cách trang điểm</label>
                        <div className="grid grid-cols-3 gap-2">
                            <OptionButton text="Không" active={options.makeupStyle === 'none'} onClick={() => handleOptionChange('makeupStyle', 'none')} />
                            <OptionButton text="Tự nhiên" active={options.makeupStyle === 'natural'} onClick={() => handleOptionChange('makeupStyle', 'natural')} />
                            <OptionButton text="Lộng lẫy" active={options.makeupStyle === 'glamorous'} onClick={() => handleOptionChange('makeupStyle', 'glamorous')} />
                        </div>
                    </div>
                     <div>
                        <label className="block text-gray-400 text-xs mb-2">Màu tóc</label>
                        <input
                            type="text"
                            value={options.hairColor}
                            onChange={e => handleOptionChange('hairColor', e.target.value)}
                            placeholder="VD: màu nâu sô cô la, đỏ rượu vang"
                            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                </div>
            </AccordionItem>
             <AccordionItem title="Điều chỉnh cơ thể" isOpen={openAccordion === 'body'} onToggle={() => handleAccordionToggle('body')}>
                 <div className="space-y-4">
                    <Slider label="Làm thon eo" value={options.waistSlimness} onChange={v => handleOptionChange('waistSlimness', v)} />
                    <Slider label="Mở rộng hông" value={options.hipWidth} onChange={v => handleOptionChange('hipWidth', v)} />
                    <Slider label="Làm thon tay" value={options.armSlimness} onChange={v => handleOptionChange('armSlimness', v)} />
                    <Slider label="Làm thon chân" value={options.legSlimness} onChange={v => handleOptionChange('legSlimness', v)} />
                </div>
             </AccordionItem>
             <AccordionItem title="Chỉnh sửa nền" isOpen={openAccordion === 'background'} onToggle={() => handleAccordionToggle('background')}>
                 <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                        <OptionButton text="Giữ nguyên" active={options.backgroundAction === 'none'} onClick={() => handleOptionChange('backgroundAction', 'none')} />
                        <OptionButton text="Trong suốt" active={options.backgroundAction === 'transparent'} onClick={() => handleOptionChange('backgroundAction', 'transparent')} />
                        <OptionButton text="Nền trắng" active={options.backgroundAction === 'white'} onClick={() => handleOptionChange('backgroundAction', 'white')} />
                        <OptionButton text="Mô tả" active={options.backgroundAction === 'description'} onClick={() => handleOptionChange('backgroundAction', 'description')} />
                    </div>
                     {options.backgroundAction === 'description' && (
                        <textarea
                            value={options.backgroundDescription}
                            onChange={e => handleOptionChange('backgroundDescription', e.target.value)}
                            placeholder="VD: một bãi biển nhiệt đới"
                            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-blue-500 focus:border-blue-500"
                            rows={2}
                        />
                     )}
                     <Toggle label="Thêm bóng đổ" checked={options.addShadow} onChange={c => handleOptionChange('addShadow', c)} />
                 </div>
            </AccordionItem>
        </div>
      </div>
      <div className="p-4 mt-auto border-t border-gray-700 space-y-2">
        <button
            onClick={() => setOptions(initialOptions)}
            className="w-full bg-gray-600 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-md text-sm"
        >
            Reset tất cả tùy chọn
        </button>
        <button
          onClick={() => onGenerate(options)}
          disabled={isLoading || !originalImage || limitReached}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md"
        >
          {isLoading ? 'Đang xử lý...' : limitReached ? 'Đã đạt giới hạn' : 'Áp Dụng Chỉnh Sửa'}
        </button>
      </div>
    </aside>
  );
};

export default ProfessionalAIEditingPanel;
