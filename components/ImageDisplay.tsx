import React, { useState, useRef, useEffect } from 'react';
import { DownloadIcon } from './icons/Icons';

interface ImageDisplayProps {
  originalImage: string | null;
  editedImage: string | null;
  isLoading: boolean;
  onArrangeClick: () => void;
  showArrangeButton: boolean;
  restoredVersions: string[];
  onSelectVersion: (imageUrl: string) => void;
}

const BeforeAfterSlider: React.FC<{ before: string; after: string; afterStyle?: React.CSSProperties }> = ({ before, after, afterStyle }) => {
    const [sliderPosition, setSliderPosition] = useState(50);
    const imageContainerRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);

    const handleMove = (clientX: number) => {
        if (!imageContainerRef.current) return;
        const rect = imageContainerRef.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
        const percent = (x / rect.width) * 100;
        setSliderPosition(percent);
    };

    const handleMouseDown = () => {
        isDragging.current = true;
    };
    
    const handleMouseUp = () => {
        isDragging.current = false;
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        if (!isDragging.current) return;
        handleMove(e.clientX);
    };
    
    const handleMouseLeave = () => {
        isDragging.current = false;
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
        handleMove(e.touches[0].clientX);
    };

    return (
        <div 
            ref={imageContainerRef}
            className="relative w-full max-w-lg aspect-[3/4] select-none cursor-ew-resize rounded-lg overflow-hidden"
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleMouseDown}
            onTouchEnd={handleMouseUp}
            onTouchMove={handleTouchMove}
        >
            <img src={before} alt="Original" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
            <div
                className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
            >
                <img src={after} alt="Edited" className="absolute inset-0 w-full h-full object-contain" style={afterStyle} />
            </div>
            <div
                className="absolute top-0 bottom-0 bg-white/70 w-1 cursor-ew-resize"
                style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 bg-white rounded-full p-1 border-2 border-gray-800 shadow-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                    </svg>
                </div>
            </div>
        </div>
    );
};

// --- Filter Definitions ---
const interpolate = (base: number, intensity: number) => 1 + (base - 1) * (intensity / 100);

const filters = [
  { name: 'None', css: () => 'none' },
  { name: 'Vintage', css: (i: number) => `sepia(${0.6 * i/100}) contrast(${interpolate(1.1, i)}) brightness(${interpolate(0.95, i)}) saturate(${interpolate(1.2, i)})` },
  { name: 'B&W', css: (i: number) => `grayscale(${i/100})` },
  { name: 'Sepia', css: (i: number) => `sepia(${0.8 * i/100})` },
  { name: 'Cool', css: (i: number) => `contrast(${interpolate(1.1, i)}) brightness(${interpolate(1.05, i)}) saturate(${interpolate(0.85, i)})` },
  { name: 'Warm', css: (i: number) => `contrast(${interpolate(1.1, i)}) brightness(${interpolate(1.05, i)}) saturate(${interpolate(1.3, i)})` },
];


const ImageDisplay: React.FC<ImageDisplayProps> = ({ originalImage, editedImage, isLoading, onArrangeClick, showArrangeButton, restoredVersions, onSelectVersion }) => {
  const [activeFilter, setActiveFilter] = useState('None');
  const [filterIntensity, setFilterIntensity] = useState(100);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(editedImage);

  const activeFilterCss = filters.find(f => f.name === activeFilter)?.css(filterIntensity) || 'none';
  const imageStyle: React.CSSProperties = { filter: activeFilterCss, transition: 'filter 0.2s ease-in-out' };

  useEffect(() => {
    if (!editedImage) {
        setDownloadUrl(null);
        return;
    }

    if (activeFilter === 'None') {
        setDownloadUrl(editedImage);
        return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        setDownloadUrl(editedImage); // Fallback
        return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous'; 
    img.src = editedImage;

    img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.filter = activeFilterCss;
        ctx.drawImage(img, 0, 0);
        setDownloadUrl(canvas.toDataURL('image/png'));
    };

    img.onerror = () => {
         setDownloadUrl(editedImage); // Fallback on error
    }

  }, [editedImage, activeFilter, filterIntensity, activeFilterCss]);


  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="w-full max-w-lg aspect-[3/4] bg-gray-700 rounded-lg flex flex-col items-center justify-center animate-pulse">
          <svg className="w-12 h-12 text-blue-500 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-4 text-white">Đang xử lý ảnh bằng AI...</p>
        </div>
      );
    }

    if (originalImage && editedImage) {
      return <BeforeAfterSlider before={originalImage} after={editedImage} afterStyle={imageStyle} />;
    }
    
    if (originalImage && !editedImage) {
        return <img src={originalImage} alt="Preview" className="max-w-lg w-full rounded-lg object-contain aspect-[3/4]" />;
    }

    return (
      <div className="w-full max-w-lg aspect-[3/4] bg-gray-700 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-500">
        <p className="text-gray-400">Vui lòng tải ảnh lên để bắt đầu</p>
      </div>
    );
  };
  
  return (
    <div className="flex flex-col items-center justify-center w-full h-full">
        {renderContent()}
        {editedImage && !isLoading && (
            <>
              <div className="mt-6 flex space-x-4">
                  {showArrangeButton && (
                      <button onClick={onArrangeClick} className="bg-gray-600 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-md">
                          Cắt & Xếp ảnh để in
                      </button>
                  )}
                  <a href={downloadUrl || '#'} download="filtered-photo.png" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md flex items-center space-x-2">
                      <DownloadIcon />
                      <span>Tải ảnh đơn</span>
                  </a>
              </div>
              
              <div className="mt-6 w-full max-w-lg">
                  <h3 className="text-md font-semibold text-white mb-3 text-center">Bộ lọc màu</h3>
                  <div className="flex justify-center flex-wrap gap-2 p-3 bg-gray-900/50 rounded-lg">
                      {filters.map(filter => (
                          <button 
                              key={filter.name} 
                              onClick={() => setActiveFilter(filter.name)}
                              className={`px-4 py-2 text-xs rounded-md transition-colors ${activeFilter === filter.name ? 'bg-blue-600 text-white ring-2 ring-blue-400' : 'bg-gray-700 hover:bg-gray-600'}`}
                          >
                              {filter.name}
                          </button>
                      ))}
                  </div>
                  {activeFilter !== 'None' && (
                      <div className="mt-4 p-3 bg-gray-900/50 rounded-lg">
                          <label className="block mb-2 text-gray-400 text-sm text-center flex justify-between items-center">
                              <span>Cường độ</span>
                              <span className="font-mono text-white bg-gray-700 px-2 py-1 rounded-md text-xs">{filterIntensity}%</span>
                          </label>
                          <input
                              type="range"
                              min="0"
                              max="100"
                              value={filterIntensity}
                              onChange={e => setFilterIntensity(Number(e.target.value))}
                              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                          />
                      </div>
                  )}
              </div>
            </>
        )}
        
        {restoredVersions.length > 1 && !isLoading && (
            <div className="mt-8 w-full max-w-3xl">
                <h3 className="text-lg font-semibold text-white mb-3 text-center">Thư viện phiên bản</h3>
                <div className="flex items-center gap-4 p-4 bg-gray-900/50 rounded-lg overflow-x-auto">
                    {restoredVersions.map((versionUrl, index) => (
                        <button 
                            key={index} 
                            onClick={() => onSelectVersion(versionUrl)}
                            className={`flex-shrink-0 w-24 h-32 rounded-md overflow-hidden transition-all duration-200 focus:outline-none ring-2 ring-offset-2 ring-offset-gray-800 ${
                                editedImage === versionUrl ? 'ring-blue-500 scale-105' : 'ring-transparent hover:ring-blue-400 opacity-80 hover:opacity-100'
                            }`}
                        >
                            <img src={versionUrl} alt={`Version ${index + 1}`} className="w-full h-full object-cover" />
                        </button>
                    ))}
                </div>
            </div>
        )}
    </div>
  );
};

export default ImageDisplay;