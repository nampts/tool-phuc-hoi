import React from 'react';
import { type BatchImage } from '../types';
import { DownloadIcon } from './icons/Icons';

interface BatchImageDisplayProps {
  batchImages: BatchImage[];
  onArrangeClick: () => void;
}

const ImageCard: React.FC<{ image: BatchImage }> = ({ image }) => {
    return (
        <div className="relative aspect-[4/5] bg-gray-700 rounded-lg overflow-hidden flex flex-col group">
            <div className="flex-1 grid grid-cols-2 gap-px bg-gray-600">
                <div className="relative">
                    <img src={image.original} alt="Original" className="w-full h-full object-cover" />
                    <div className="absolute bottom-0 left-0 bg-black/50 text-white text-xs px-2 py-1 rounded-tr-md">Gốc</div>
                </div>
                <div className="relative bg-gray-800 flex items-center justify-center">
                    {image.edited && <img src={image.edited} alt="Edited" className="w-full h-full object-cover" />}
                    {image.edited && <div className="absolute bottom-0 right-0 bg-black/50 text-white text-xs px-2 py-1 rounded-tl-md">Sửa</div>}
                </div>
            </div>
            {image.error && <div className="bg-red-500 text-white text-xs p-2 text-center">{image.error}</div>}
            
            {image.isLoading && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center backdrop-blur-sm">
                    <svg className="w-8 h-8 text-blue-400 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="text-white text-sm mt-2">Đang xử lý...</p>
                </div>
            )}

            {image.edited && !image.isLoading && (
                 <a href={image.edited} download={`edited-${image.file.name}`} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <DownloadIcon />
                    <span>Tải ảnh</span>
                </a>
            )}
        </div>
    );
}

const BatchImageDisplay: React.FC<BatchImageDisplayProps> = ({ batchImages, onArrangeClick }) => {
  const hasSuccessfulImages = batchImages.some(img => img.edited);

  if (batchImages.length === 0) {
    return (
        <div className="w-full h-full flex items-center justify-center">
            <div className="text-center p-8 border-2 border-dashed border-gray-600 rounded-lg max-w-md">
                <h2 className="text-xl font-semibold text-white">Trình chỉnh sửa hàng loạt</h2>
                <p className="text-gray-400 mt-2">
                    Tải lên nhiều ảnh trong bảng điều khiển bên trái để bắt đầu. Tất cả các cài đặt bạn chọn sẽ được áp dụng cho mọi ảnh.
                </p>
            </div>
        </div>
    );
  }
  
  return (
    <div className="w-full h-full p-4 flex flex-col">
        {hasSuccessfulImages && (
            <div className="flex-shrink-0 mb-4 flex justify-center">
                <button 
                    onClick={onArrangeClick} 
                    className="bg-green-600 hover:bg-green-500 text-white font-semibold py-2 px-6 rounded-md transition-colors"
                >
                    Cắt & Xếp ảnh để in
                </button>
            </div>
        )}
        <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {batchImages.map((image) => (
                <ImageCard key={image.id} image={image} />
                ))}
            </div>
        </div>
    </div>
  );
};

export default BatchImageDisplay;