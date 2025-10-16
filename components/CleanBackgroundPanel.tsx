import React, { useState, useRef, useEffect } from 'react';
import { type CleanBackgroundOptions } from '../types';

interface CleanBackgroundPanelProps {
  onImageUpload: (file: File) => void;
  onGenerate: (options: CleanBackgroundOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  editedImage: string | null;
  limitReached: boolean;
}

const ActionButton: React.FC<{ onClick: () => void; disabled: boolean; children: React.ReactNode; }> = ({ onClick, disabled, children }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-md transition-colors text-sm"
    >
      {children}
    </button>
);


const CleanBackgroundPanel: React.FC<CleanBackgroundPanelProps> = ({ onImageUpload, onGenerate, isLoading, originalImage, editedImage, limitReached }) => {
  const [description, setDescription] = useState('');
  const [viewState, setViewState] = useState<'options' | 'result'>('options');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!originalImage) {
      setViewState('options');
      setDescription('');
      return;
    }
    
    if (editedImage && !isLoading) {
      setViewState('result');
    } else if (!editedImage) {
      setViewState('options');
    }
  }, [originalImage, editedImage, isLoading]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onImageUpload(event.target.files[0]);
    }
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleGenerate = (mode: CleanBackgroundOptions['mode']) => {
      if (mode === 'description' && !description.trim()) {
          return;
      }
      onGenerate({ mode, description });
  }
  
  const commonButtonProps = {
      disabled: isLoading || !originalImage || limitReached,
  };

  const renderContent = () => {
    if (viewState === 'result' && !isLoading) {
      return (
        <div className="p-4 bg-[#2d3038] rounded-lg space-y-4 text-center">
            <h3 className="text-green-400 font-semibold text-lg">Xóa thành công!</h3>
            <p className="text-xs text-gray-400">
                Ảnh của bạn đã được cập nhật. Bạn có thể tiếp tục xóa các đối tượng khác hoặc tải ảnh về.
            </p>
            <button
              onClick={() => setViewState('options')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-md transition-colors"
            >
              Chọn thêm tính năng
            </button>
        </div>
      );
    }

    return (
        <>
            <div className="p-4 bg-[#2d3038] rounded-lg space-y-3">
                <h3 className="text-white font-semibold text-center">Tự động xóa</h3>
                <p className="text-xs text-gray-400 text-center pb-2">Để AI tự nhận diện và xóa các đối tượng phổ biến.</p>
                <ActionButton onClick={() => handleGenerate('wires')} {...commonButtonProps}>
                    {isLoading ? 'Đang xử lý...' : 'Xóa Dây Điện & Dây Thừng'}
                </ActionButton>
                <ActionButton onClick={() => handleGenerate('poles')} {...commonButtonProps}>
                    {isLoading ? 'Đang xử lý...' : 'Xóa Cột Điện & Cột Buồm'}
                </ActionButton>
                <ActionButton onClick={() => handleGenerate('wires_and_poles')} {...commonButtonProps}>
                    {isLoading ? 'Đang xử lý...' : 'Xóa Dây điện, Dây thừng & Cột'}
                </ActionButton>
                 <ActionButton onClick={() => handleGenerate('people')} {...commonButtonProps}>
                    {isLoading ? 'Đang xử lý...' : 'Xóa Người'}
                </ActionButton>
                <ActionButton onClick={() => handleGenerate('dust')} {...commonButtonProps}>
                    {isLoading ? 'Đang xử lý...' : 'Xóa Bụi & Đốm'}
                </ActionButton>
                <ActionButton onClick={() => handleGenerate('glare')} {...commonButtonProps}>
                    {isLoading ? 'Đang xử lý...' : 'Xóa Lóa Sáng & Phản Chiếu'}
                </ActionButton>
                <ActionButton onClick={() => handleGenerate('watermarks')} {...commonButtonProps}>
                    {isLoading ? 'Đang xử lý...' : 'Xóa Watermark & Chữ'}
                </ActionButton>
            </div>

            <div className="p-4 bg-[#2d3038] rounded-lg space-y-3">
                <h3 className="text-white font-semibold text-center">Xóa theo mô tả</h3>
                <p className="text-xs text-gray-400 text-center pb-2">Mô tả đối tượng bạn muốn xóa khỏi ảnh.</p>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  placeholder="Ví dụ: xóa chiếc ô tô màu đỏ, xóa túi rác ở góc phải..." 
                  className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-cyan-500 focus:border-cyan-500" 
                  rows={3} 
                  disabled={isLoading || !originalImage}
                />
                 <ActionButton 
                    onClick={() => handleGenerate('description')} 
                    disabled={commonButtonProps.disabled || !description.trim()}
                 >
                    {isLoading ? 'Đang xử lý...' : 'Xóa Theo Mô Tả'}
                </ActionButton>
            </div>
        </>
    );
  }

  return (
    <aside className="w-[360px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
      <div className="p-4">
        <h2 className="text-white font-semibold text-center text-lg mb-2">Xóa Vật Thể Thông Minh</h2>
        <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center mb-4 overflow-hidden border-2 border-dashed border-gray-600">
          {originalImage ? (
            <img src={originalImage} alt="Uploaded preview" className="object-contain h-full w-full" />
          ) : (
            <p className="text-gray-400">Xem trước ảnh</p>
          )}
        </div>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
          Tải ảnh lên
        </button>
      </div>

      <div className="flex-1 p-4 space-y-4 text-sm">
        {renderContent()}
      </div>
      
      {limitReached && !isLoading && (
          <div className="p-4 mt-auto border-t border-gray-700">
              <div className="w-full bg-red-800/50 text-red-300 font-bold py-3 px-4 rounded-md text-center">
                  Đã đạt giới hạn
              </div>
          </div>
      )}
    </aside>
  );
};

export default CleanBackgroundPanel;