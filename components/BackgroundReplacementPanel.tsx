import React, { useState, useRef, useEffect } from 'react';
import { type BackgroundReplacementOptions } from '../types';

interface BackgroundReplacementPanelProps {
  onImageUpload: (file: File) => void;
  onGenerate: (options: BackgroundReplacementOptions, refinementPrompt?: string) => void;
  isLoading: boolean;
  originalImage: string | null;
  editedImage: string | null;
  limitReached: boolean;
}

const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
    <button
        onClick={onClick}
        className={`flex-1 py-2 text-sm font-semibold transition-colors rounded-t-md ${
            active ? 'bg-[#2d3038] text-white' : 'bg-gray-800/50 text-gray-400 hover:bg-gray-700'
        }`}
    >
        {children}
    </button>
);

const fileToBase64DataUrl = (dataUrl: string): Promise<{ base64Data: string, mimeType: string }> => {
    return new Promise((resolve) => {
        const [header, base64Data] = dataUrl.split(',');
        const mimeType = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
        resolve({ base64Data, mimeType });
    });
};

const BackgroundReplacementPanel: React.FC<BackgroundReplacementPanelProps> = ({ onImageUpload, onGenerate, isLoading, originalImage, editedImage, limitReached }) => {
  const [mode, setMode] = useState<'description' | 'upload'>('description');
  const [description, setDescription] = useState('');
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [viewState, setViewState] = useState<'options' | 'result'>('options');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!originalImage) {
      setViewState('options');
      setDescription('');
      setRefinementPrompt('');
      setBackgroundImage(null);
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
  
  const handleUploadClick = () => fileInputRef.current?.click();

  const handleBgFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
        const reader = new FileReader();
        reader.onloadend = () => setBackgroundImage(reader.result as string);
        reader.readAsDataURL(event.target.files[0]);
    }
  };

  const handleBgUploadClick = () => bgFileInputRef.current?.click();

  const handleGenerate = async () => {
      let options: BackgroundReplacementOptions;
      if (mode === 'description') {
          if (!description.trim()) return;
          options = { mode: 'description', description };
      } else { // upload
          if (!backgroundImage) return;
          const { base64Data, mimeType } = await fileToBase64DataUrl(backgroundImage);
          options = { mode: 'upload', backgroundImage: { base64: base64Data, mimeType } };
      }
      onGenerate(options);
  }

  const handleRefine = () => {
      if (!refinementPrompt.trim()) return;
      const options: BackgroundReplacementOptions = { mode: 'description', description: refinementPrompt };
      onGenerate(options, refinementPrompt);
  }

  const commonButtonDisabled = isLoading || !originalImage || limitReached;

  const renderOptions = () => (
      <div className="p-4 bg-[#2d3038] rounded-lg space-y-3">
          <div className="flex">
              <TabButton active={mode === 'description'} onClick={() => setMode('description')}>Bằng mô tả</TabButton>
              <TabButton active={mode === 'upload'} onClick={() => setMode('upload')}>Tải phông nền lên</TabButton>
          </div>
          {mode === 'description' ? (
              <textarea 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                placeholder="Ví dụ: bãi biển hoàng hôn, thành phố về đêm, studio chuyên nghiệp..." 
                className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-purple-500 focus:border-purple-500" 
                rows={4} 
                disabled={isLoading}
              />
          ) : (
              <div>
                  <input type="file" accept="image/*" ref={bgFileInputRef} onChange={handleBgFileChange} className="hidden" />
                  <div 
                      onClick={handleBgUploadClick}
                      className="h-24 w-full bg-gray-700 rounded-md flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-600 hover:border-purple-500 cursor-pointer"
                  >
                      {backgroundImage ? (
                          <img src={backgroundImage} alt="Background preview" className="object-cover h-full w-full" />
                      ) : (
                          <p className="text-gray-400 text-xs text-center">Nhấn để tải phông nền</p>
                      )}
                  </div>
              </div>
          )}
          <button 
              onClick={handleGenerate}
              disabled={commonButtonDisabled || (mode === 'description' && !description.trim()) || (mode === 'upload' && !backgroundImage)}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-500 text-white font-bold py-3 px-4 rounded-md transition-colors"
          >
              {isLoading ? 'Đang ghép nền...' : 'Thay Phông Nền'}
          </button>
      </div>
  );

  const renderResult = () => (
      <div className="p-4 bg-[#2d3038] rounded-lg space-y-4 text-center">
          <h3 className="text-green-400 font-semibold text-lg">Thay nền thành công!</h3>
          <p className="text-xs text-gray-400">
              Bạn có thể tiếp tục thay đổi nền hoặc mô tả để tinh chỉnh thêm.
          </p>
          <button
            onClick={() => { setViewState('options'); setRefinementPrompt(''); setDescription(''); setBackgroundImage(null); }}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors"
          >
            Chọn Thêm Tính Năng
          </button>
          <div className="space-y-2">
            <textarea 
                value={refinementPrompt} 
                onChange={(e) => setRefinementPrompt(e.target.value)} 
                placeholder="Tinh chỉnh thêm... (VD: làm cho ánh sáng ấm hơn, thêm bóng đổ nhẹ)" 
                className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-purple-500 focus:border-purple-500" 
                rows={2} 
                disabled={isLoading}
            />
             <button 
                onClick={handleRefine}
                disabled={commonButtonDisabled || !refinementPrompt.trim()}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors"
            >
                {isLoading ? 'Đang tinh chỉnh...' : 'Tinh Chỉnh'}
            </button>
          </div>
      </div>
  );

  return (
    <aside className="w-[360px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
      <div className="p-4">
        <h2 className="text-white font-semibold text-center text-lg mb-2">Thay Phông Nền AI</h2>
        <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center mb-4 overflow-hidden border-2 border-dashed border-gray-600">
          {originalImage ? (
            <img src={originalImage} alt="Uploaded preview" className="object-contain h-full w-full" />
          ) : (
            <p className="text-gray-400">Xem trước ảnh</p>
          )}
        </div>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
          Tải ảnh gốc
        </button>
      </div>

      <div className="flex-1 p-4 space-y-4 text-sm">
        {viewState === 'options' ? renderOptions() : renderResult()}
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

export default BackgroundReplacementPanel;