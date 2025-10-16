import React, { useState, useRef } from 'react';
import { type FaceExpressionOptions } from '../types';

interface FaceExpressionPanelProps {
  onImageUpload: (file: File) => void;
  onGenerate: (options: FaceExpressionOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  limitReached: boolean;
}

const initialOptions: FaceExpressionOptions = {
    faceRotation: 'Nhìn thẳng',
    eyeControl: 'Mặc định',
    expression: 'Mặc định',
};

const OptionButton: React.FC<{ text: string; active: boolean; onClick: () => void, disabled?: boolean }> = ({ text, active, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`px-3 py-2 text-xs rounded-md transition-colors w-full ${
      active ? 'bg-indigo-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
  >
    {text}
  </button>
);

const ControlGroup: React.FC<{ title: string, options: string[], selected: string, onSelect: (value: string) => void }> = ({ title, options, selected, onSelect }) => (
    <div className="p-4 bg-[#2d3038] rounded-lg">
        <h3 className="font-semibold text-white mb-3 text-sm text-center">{title}</h3>
        <div className={`grid gap-2 ${options.length > 5 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {options.map(item => (
                <OptionButton
                    key={item}
                    text={item}
                    active={selected === item}
                    onClick={() => onSelect(item)}
                />
            ))}
        </div>
    </div>
);


const FaceExpressionPanel: React.FC<FaceExpressionPanelProps> = ({ onImageUpload, onGenerate, isLoading, originalImage, limitReached }) => {
    const [options, setOptions] = useState<FaceExpressionOptions>(initialOptions);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleOptionChange = <K extends keyof FaceExpressionOptions>(key: K, value: FaceExpressionOptions[K]) => {
        setOptions(prev => ({ ...prev, [key]: value }));
    };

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
                    <h2 className="text-white font-semibold">Chỉnh sửa khuôn mặt & biểu cảm</h2>
                    <button
                        onClick={() => setOptions(initialOptions)}
                        className="text-xs text-gray-400 hover:text-white hover:bg-gray-700 px-2 py-1 rounded-md transition-colors"
                    >
                        Reset
                    </button>
                </div>
                
                <div className="space-y-3">
                    <ControlGroup 
                        title="Xoay Mặt"
                        options={['Nhìn thẳng', 'Xoay trái', 'Xoay phải', 'Ngước lên', 'Cúi xuống']}
                        selected={options.faceRotation}
                        onSelect={(value) => handleOptionChange('faceRotation', value as any)}
                    />
                    <ControlGroup 
                        title="Điều Khiển Mắt"
                        options={['Mặc định', 'Mở mắt', 'Nhắm mắt', 'Nhìn thẳng', 'Nhìn trái', 'Nhìn phải' , 'Nhìn lên', 'Nhìn xuống']}
                        selected={options.eyeControl}
                        onSelect={(value) => handleOptionChange('eyeControl', value as any)}
                    />
                     <ControlGroup 
                        title="Thay Đổi Biểu Cảm"
                        options={['Mặc định', 'Thêm nụ cười', 'Xóa nụ cười']}
                        selected={options.expression}
                        onSelect={(value) => handleOptionChange('expression', value as any)}
                    />
                </div>
            </div>
            <div className="p-4 mt-auto border-t border-gray-700">
                <button
                    onClick={() => onGenerate(options)}
                    disabled={isLoading || !originalImage || limitReached}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
                >
                {isLoading ? 'Đang chỉnh sửa...' : limitReached ? 'Đã đạt giới hạn' : 'Áp dụng chỉnh sửa'}
                </button>
            </div>
        </aside>
    );
};

export default FaceExpressionPanel;