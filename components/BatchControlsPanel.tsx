import React, { useState, useRef, ReactNode } from 'react';
import { type EditingOptions, type BatchImage } from '../types';

interface BatchControlsPanelProps {
  onBatchImageUpload: (files: FileList) => void;
  onGenerateBatch: (options: EditingOptions, customPrompt: string, customClothingImage: string | null) => void;
  onRemoveBatchImage: (id: number) => void;
  isLoading: boolean;
  batchImages: BatchImage[];
  limitReached: boolean;
}

const OptionButton: React.FC<{ text: string; active: boolean; onClick: () => void, disabled?: boolean }> = ({ text, active, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`px-3 py-2 text-xs rounded-md transition-colors ${
      active ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
  >
    {text}
  </button>
);

const clothingCategories: Record<string, string[]> = {
  'Sơ mi': [
    'Sơ mi trắng',
    'Sơ mi xanh',
    'Sơ mi đen',
    'Sơ mi caro',
  ],
  'Vest': [
    'Vest đen',
    'Vest xanh navy',
    'Vest xám',
    'Vest kèm cà vạt',
  ],
  'Áo dài': [
    'Áo dài trắng',
    'Áo dài hồng',
  ],
};

const AccordionItem: React.FC<{ title: string; children: ReactNode; isOpen: boolean; onToggle: () => void; }> = ({ title, children, isOpen, onToggle }) => (
    <div className="border-b border-gray-700 last:border-b-0">
        <h2>
            <button
                type="button"
                onClick={onToggle}
                className="flex items-center justify-between w-full p-4 font-medium text-left text-gray-300 hover:bg-gray-700/50 transition-colors"
                aria-expanded={isOpen}
            >
                <span>{title}</span>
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
        </h2>
        <div className={`grid overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className="overflow-hidden">
                <div className="p-4 pt-0">
                    {children}
                </div>
            </div>
        </div>
    </div>
);


const BatchControlsPanel: React.FC<BatchControlsPanelProps> = ({ onBatchImageUpload, onGenerateBatch, onRemoveBatchImage, isLoading, batchImages, limitReached }) => {
  const [options, setOptions] = useState<EditingOptions>({
    gender: 'Nữ',
    subject: 'Thanh niên',
    clothing: 'Giữ nguyên',
    hairstyle: 'Giữ nguyên',
    background: 'Xanh',
    beautifySkin: 50,
    brightness: 50,
  });
  const [customPrompt, setCustomPrompt] = useState('');
  const [activeClothingCategory, setActiveClothingCategory] = useState<string | null>(null);
  const [customClothingImage, setCustomClothingImage] = useState<string | null>(null);
  const [openAccordion, setOpenAccordion] = useState<string | null>('clothing');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customClothingFileInputRef = useRef<HTMLInputElement>(null);
  
  const handleAccordionToggle = (accordionId: string) => {
      setOpenAccordion(prev => prev === accordionId ? null : accordionId);
  };

  const handleOptionChange = <K extends keyof EditingOptions>(key: K, value: EditingOptions[K]) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleClothingOptionClick = (clothing: string) => {
    handleOptionChange('clothing', clothing);
    if (clothing === 'Giữ nguyên') {
        setActiveClothingCategory(null);
    }
    setCustomClothingImage(null); // Clear custom clothing
  }
  
  const handleCategoryClick = (category: string) => {
      setActiveClothingCategory(prev => prev === category ? null : category);
      if (activeClothingCategory !== category) {
        setCustomClothingImage(null); // Clear custom clothing
      }
  }
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      onBatchImageUpload(event.target.files);
    }
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleCustomClothingFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setCustomClothingImage(reader.result as string);
            handleOptionChange('clothing', 'Giữ nguyên'); // Deselect preset
            setActiveClothingCategory(null); // Close dropdown
        };
        reader.readAsDataURL(event.target.files[0]);
    }
  };

  const handleCustomClothingUploadClick = () => {
      customClothingFileInputRef.current?.click();
  };

  const removeCustomClothing = () => {
      setCustomClothingImage(null);
      if(customClothingFileInputRef.current) {
          customClothingFileInputRef.current.value = "";
      }
  }

  const isHexColor = (value: string) => /^#([0-9A-F]{3}){1,2}$/i.test(value);
  const presetBgColors: Record<string, string> = { 'Xanh': '#add8e6', 'Trắng': '#ffffff', 'Xám': '#808080' };
  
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
              <p className="text-gray-400 text-center text-sm">Tải lên nhiều ảnh để xử lý cùng lúc.</p>
            </div>
          )}
        </div>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />
        <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
          Tải ảnh lên
        </button>
      </div>

      <div className="flex-1 p-4 pt-0 space-y-6 text-sm">
        <h2 className="text-white font-semibold">2. Tùy chỉnh chung</h2>
        <div className="border border-gray-700 rounded-lg bg-[#2d3038]">
          <AccordionItem title="Giới tính & Đối tượng" isOpen={openAccordion === 'subject'} onToggle={() => handleAccordionToggle('subject')}>
              <div className="space-y-4">
                  <div>
                      <label className="block mb-2 text-gray-400 text-xs">Giới tính</label>
                      <div className="grid grid-cols-2 gap-2">
                        <OptionButton text="Nữ" active={options.gender === 'Nữ'} onClick={() => handleOptionChange('gender', 'Nữ')} />
                        <OptionButton text="Nam" active={options.gender === 'Nam'} onClick={() => handleOptionChange('gender', 'Nam')} />
                      </div>
                  </div>
                   <div>
                      <label className="block mb-2 text-gray-400 text-xs">Đối tượng</label>
                      <div className="grid grid-cols-3 gap-2">
                        <OptionButton text="Người lớn" active={options.subject === 'Người lớn'} onClick={() => handleOptionChange('subject', 'Người lớn')} />
                        <OptionButton text="Thanh niên" active={options.subject === 'Thanh niên'} onClick={() => handleOptionChange('subject', 'Thanh niên')} />
                        <OptionButton text="Trẻ em" active={options.subject === 'Trẻ em'} onClick={() => handleOptionChange('subject', 'Trẻ em')} />
                      </div>
                  </div>
              </div>
          </AccordionItem>
          <AccordionItem title="Trang phục" isOpen={openAccordion === 'clothing'} onToggle={() => handleAccordionToggle('clothing')}>
              <input type="file" accept="image/*" ref={customClothingFileInputRef} onChange={handleCustomClothingFileChange} className="hidden" />
              <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-3 gap-2">
                      <OptionButton 
                          text="Giữ nguyên" 
                          active={options.clothing === 'Giữ nguyên' && !customClothingImage} 
                          onClick={() => handleClothingOptionClick('Giữ nguyên')} 
                      />
                       {Object.keys(clothingCategories).map(category => (
                          <OptionButton 
                              key={category}
                              text={category}
                              active={activeClothingCategory === category}
                              onClick={() => handleCategoryClick(category)}
                          />
                      ))}
                      <OptionButton 
                          text="Tải lên"
                          active={!!customClothingImage}
                          onClick={handleCustomClothingUploadClick}
                      />
                  </div>
                  {customClothingImage && (
                      <div className="p-3 bg-gray-800/50 rounded-md mt-2 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                              <img src={customClothingImage} alt="Custom clothing preview" className="w-12 h-12 object-cover rounded-md" />
                              <span className="text-xs text-gray-300">Trang phục tùy chỉnh</span>
                          </div>
                          <button onClick={removeCustomClothing} className="text-red-500 hover:text-red-400 font-bold text-2xl leading-none flex-shrink-0 mr-2">&times;</button>
                      </div>
                  )}
                  {activeClothingCategory && clothingCategories[activeClothingCategory] && (
                      <div className="p-3 bg-gray-800/50 rounded-md mt-2">
                          <div className="flex flex-wrap gap-2">
                              {clothingCategories[activeClothingCategory].map(item => (
                                  <OptionButton 
                                      key={item}
                                      text={item}
                                      active={options.clothing === item}
                                      onClick={() => handleClothingOptionClick(item)}
                                  />
                              ))}
                          </div>
                      </div>
                  )}
              </div>
          </AccordionItem>
          <AccordionItem title="Kiểu tóc" isOpen={openAccordion === 'hairstyle'} onToggle={() => handleAccordionToggle('hairstyle')}>
            <div className="flex flex-wrap gap-2">
                {['Giữ nguyên', 'Gọn gàng', 'Tóc ngắn', 'Tóc dài', 'Tóc búi gọn', 'Tóc Bob', 'Tóc Layer', 'Tóc Undercut', 'Tóc Side Part'].map(item => (
                    <OptionButton key={item} text={item} active={options.hairstyle === item} onClick={() => handleOptionChange('hairstyle', item)} />
                ))}
            </div>
          </AccordionItem>
          <AccordionItem title="Màu nền" isOpen={openAccordion === 'background'} onToggle={() => handleAccordionToggle('background')}>
             <div className="grid grid-cols-3 gap-2">
                <OptionButton text="Xanh" active={options.background === 'Xanh'} onClick={() => handleOptionChange('background', 'Xanh')} />
                <OptionButton text="Trắng" active={options.background === 'Trắng'} onClick={() => handleOptionChange('background', 'Trắng')} />
                <OptionButton text="Xám" active={options.background === 'Xám'} onClick={() => handleOptionChange('background', 'Xám')} />
            </div>
             <div className="mt-3 flex items-center gap-2">
                <label htmlFor="custom-bg-color" className="relative w-8 h-8 rounded-md border-2 border-gray-600 overflow-hidden cursor-pointer" style={{ backgroundColor: isHexColor(options.background) ? options.background : presetBgColors[options.background] || 'transparent' }}>
                    <input
                        id="custom-bg-color"
                        type="color"
                        value={isHexColor(options.background) ? options.background : presetBgColors[options.background] || '#ffffff'}
                        onChange={e => handleOptionChange('background', e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                </label>
                <input
                    type="text"
                    value={options.background}
                    onChange={e => handleOptionChange('background', e.target.value)}
                    placeholder="Hex hoặc tên màu (tiếng Anh)"
                    className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
          </AccordionItem>
          <AccordionItem title="Tinh Chỉnh Da & Ánh Sáng" isOpen={openAccordion === 'adjustments'} onToggle={() => handleAccordionToggle('adjustments')}>
              <div className="space-y-4">
                  <div>
                      <label className="block mb-2 text-gray-400 flex justify-between text-xs">
                          <span>Làm đẹp da (mịn da, xóa mụn)</span>
                          <span>{options.beautifySkin}%</span>
                      </label>
                      <input type="range" min="0" max="100" value={options.beautifySkin} onChange={e => handleOptionChange('beautifySkin', parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                  </div>
                  <div>
                      <label className="block mb-2 text-gray-400 flex justify-between text-xs">
                          <span>Mức độ sáng da</span>
                          <span>{options.brightness}%</span>
                      </label>
                      <input type="range" min="0" max="100" value={options.brightness} onChange={e => handleOptionChange('brightness', parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                  </div>
              </div>
          </AccordionItem>
          <AccordionItem title="Yêu cầu thêm" isOpen={openAccordion === 'custom'} onToggle={() => handleAccordionToggle('custom')}>
            <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Ví dụ: thêm một nốt ruồi nhỏ dưới mắt trái"
                className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
            />
          </AccordionItem>
        </div>
      </div>
      <div className="p-4 mt-auto border-t border-gray-700">
        <button
          onClick={() => onGenerateBatch(options, customPrompt, customClothingImage)}
          disabled={isLoading || imagesToProcessCount === 0 || limitReached}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
        >
          {isLoading ? 'Đang tạo...' : limitReached ? 'Đã đạt giới hạn' : `Tạo ${imagesToProcessCount} ảnh`}
        </button>
      </div>
    </aside>
  );
};

export default BatchControlsPanel;