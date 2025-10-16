import React, { useState, useRef } from 'react';
import { type FaceSwapOptions } from '../types';

interface FaceSwapPanelProps {
  onImageUpload: (file: File) => void;
  onGenerate: (options: FaceSwapOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  limitReached: boolean;
}

const suggestionData = {
    style: {
        title: 'Bước 2: Thêm phong cách',
        placeholder: 'VD: Một hiệp sĩ mặc áo giáp sáng bóng...',
        options: ['Tranh kỹ thuật số, giả tưởng', 'Thành phố cyberpunk đèn neon', 'Chiến binh cổ đại, áo giáp chi tiết', 'Phi hành gia trong không gian, nền vũ trụ', 'Biểu tượng phong cách ấn tượng', 'Minh họa màu nước rực rỡ', 'Gothic và bí ẩn', 'Nhà phát minh Steampunk', 'Siêu anh hùng, hình ảnh sáng sủa', 'Phong cách nhân vật Anime', 'Kiệt tác sơn dầu', 'Pixar character']
    },
    context: {
        title: 'Bước 3: Xác định bối cảnh',
        placeholder: 'VD: Bên trong lái tàu vũ trụ...',
        options: ['Rừng sương mù', 'Cảnh báo các thành phố tương lai', 'Lâu đài bị phù phép', 'Bãi biển ngập tràn nắng', 'Tàn tích hậu tận thế', 'Thư viện ấm cúng', 'Cảnh báo lạ về hoạt động tinh xa', 'Họa tiết đồ vật học']
    },
    angle: {
        title: 'Bước 4: Đặt góc máy',
        placeholder: 'VD: Chụp từ dưới lên...',
        options: ['Cận cảnh', 'Toàn thân', 'Góc nhìn từ dưới lên', 'Góc nhìn từ trên xuống', 'Góc nghiêng', 'Cảnh rộng', 'Nhìn nghiêng', 'Góc máy qua vai']
    },
    lighting: {
        title: 'Bước 5: Chọn ánh sáng',
        placeholder: 'VD: Ánh nến lung linh...',
        options: ['Ánh sáng điện ảnh', 'Ánh sáng dịu, mịn tán', 'Biểu tượng ánh sáng ngược', 'Ánh nắng giờ vàng', 'Ánh sáng neon', 'Ánh sáng studio', 'Ánh trăng kỳ bí', 'Ánh sáng khối']
    },
};

const CreativeSection: React.FC<{
    title: string;
    placeholder: string;
    options: string[];
    selectedValue: string;
    onValueChange: (value: string) => void;
}> = ({ title, placeholder, options, selectedValue, onValueChange }) => {

    const handleButtonClick = (option: string) => {
        onValueChange(option);
    };

    return (
        <div>
            <label className="block mb-2 text-gray-400 font-semibold">{title}</label>
            <div className="p-3 bg-gray-800/50 rounded-md">
                <div className="flex flex-wrap gap-2">
                    {options.map(option => (
                        <button
                            key={option}
                            onClick={() => handleButtonClick(option)}
                            className={`px-3 py-2 text-xs rounded-md transition-colors ${selectedValue === option ? 'bg-purple-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}`}
                        >
                            {option}
                        </button>
                    ))}
                </div>
                <input
                    type="text"
                    value={selectedValue}
                    onChange={(e) => onValueChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full p-2 mt-3 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-purple-500 focus:border-purple-500"
                />
            </div>
        </div>
    );
};


const FaceSwapPanel: React.FC<FaceSwapPanelProps> = ({ onImageUpload, onGenerate, isLoading, originalImage, limitReached }) => {
    const [options, setOptions] = useState<FaceSwapOptions>({
        style: suggestionData.style.options[0],
        context: suggestionData.context.options[0],
        angle: suggestionData.angle.options[0],
        lighting: suggestionData.lighting.options[0],
        aspectRatio: '1:1',
    });
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleOptionChange = <K extends keyof FaceSwapOptions>(key: K, value: FaceSwapOptions[K]) => {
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
            <h2 className="text-white font-semibold text-center text-lg mb-2">AI Hoán Đổi Gương Mặt</h2>
            <p className="text-gray-400 text-xs text-center mb-4">Tạo ra những hình ảnh mới tuyệt đẹp bằng cách kết hợp khuôn mặt của bạn với ý tưởng sáng tạo.</p>
            <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center mb-4 overflow-hidden border-2 border-dashed border-gray-500">
            {originalImage ? (
                <img src={originalImage} alt="Uploaded preview" className="object-contain h-full w-full" />
            ) : (
                <div className="text-center text-gray-400 p-4">
                    <p className="font-semibold">Bước 1: Tải lên ảnh chân dung</p>
                    <p className="text-xs mt-1">Gương mặt rõ ràng cho kết quả tốt nhất. (PNG, JPG, WEBP)</p>
                </div>
            )}
            </div>
            <input type="file" accept="image/png, image/jpeg, image/webp" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
            <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
                Nhấn để tải lên hoặc kéo thả
            </button>
        </div>
  
        <div className="flex-1 p-4 space-y-4 text-sm">
            <CreativeSection
                title={suggestionData.style.title}
                placeholder={suggestionData.style.placeholder}
                options={suggestionData.style.options}
                selectedValue={options.style}
                onValueChange={value => handleOptionChange('style', value)}
            />
            <CreativeSection
                title={suggestionData.context.title}
                placeholder={suggestionData.context.placeholder}
                options={suggestionData.context.options}
                selectedValue={options.context}
                onValueChange={value => handleOptionChange('context', value)}
            />
            <CreativeSection
                title={suggestionData.angle.title}
                placeholder={suggestionData.angle.placeholder}
                options={suggestionData.angle.options}
                selectedValue={options.angle}
                onValueChange={value => handleOptionChange('angle', value)}
            />
            <CreativeSection
                title={suggestionData.lighting.title}
                placeholder={suggestionData.lighting.placeholder}
                options={suggestionData.lighting.options}
                selectedValue={options.lighting}
                onValueChange={value => handleOptionChange('lighting', value)}
            />
             <div>
                <label className="block mb-2 text-gray-400 font-semibold">Bước 6: Chọn tỷ lệ</label>
                <div className="grid grid-cols-3 gap-2 p-3 bg-gray-800/50 rounded-md">
                    {[
                        { label: 'Vuông (1:1)', value: '1:1' },
                        { label: 'Rộng (16:9)', value: '16:9' },
                        { label: 'Dọc (9:16)', value: '9:16' },
                        { label: 'Ngang (4:3)', value: '4:3' },
                        { label: 'Cao (3:4)', value: '3:4' },
                    ].map(({label, value}) => (
                         <button
                            key={value}
                            onClick={() => handleOptionChange('aspectRatio', value)}
                            className={`px-3 py-2 text-xs rounded-md transition-colors ${options.aspectRatio === value ? 'bg-purple-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
        <div className="p-4 mt-auto border-t border-gray-700">
            <h3 className="text-center font-semibold text-white mb-2">Sẵn sàng sáng tạo?</h3>
            <button
            onClick={handleGenerateClick}
            disabled={isLoading || !originalImage || limitReached}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
            >
            {isLoading ? 'Đang tạo...' : limitReached ? 'Đã đạt giới hạn' : 'Kết hợp hình ảnh'}
            </button>
        </div>
      </aside>
    );
  };
  
  export default FaceSwapPanel;
