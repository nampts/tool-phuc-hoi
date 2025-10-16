import React, { useState, useRef, useEffect, useCallback } from 'react';
import { DownloadIcon } from './icons/Icons';
import { type BatchImage } from '../types';

// --- Constants ---
const DPI = 300;
const INCH_TO_CM = 2.54;

const paperSizes = {
  '10x15': { widthCm: 15, heightCm: 10, label: '10x15 cm (4x6 inch)' },
};

const photoSizes = {
  '4x6': { widthCm: 4, heightCm: 6, label: '4x6 cm' },
  '3x4': { widthCm: 3, heightCm: 4, label: '3x4 cm' },
  '2x3': { widthCm: 2, heightCm: 3, label: '2x3 cm' },
  '3.5x4.5': { widthCm: 3.5, heightCm: 4.5, label: '3.5x4.5 cm' },
};

// --- Helper Function ---
const cmToPx = (cm: number) => (cm / INCH_TO_CM) * DPI;

// --- Component ---
interface ArrangePrintViewProps {
  onBack: () => void;
  editedImage?: string;
  batchImages?: BatchImage[];
}

const ArrangePrintView: React.FC<ArrangePrintViewProps> = ({ editedImage, batchImages, onBack }) => {
    const [selectedPaper, setSelectedPaper] = useState<keyof typeof paperSizes>('10x15');
    const [selectedPhoto, setSelectedPhoto] = useState<keyof typeof photoSizes>('4x6');
    const [arrangedImage, setArrangedImage] = useState<string | null>(null);
    const [isArranging, setIsArranging] = useState(true);
    const [sourceImage, setSourceImage] = useState<string | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (batchImages && batchImages.length > 0) {
            const firstEdited = batchImages.find(img => img.edited);
            if (firstEdited) {
                setSourceImage(firstEdited.edited);
            }
        } else if (editedImage) {
            setSourceImage(editedImage);
        }
    }, [editedImage, batchImages]);

    const handleArrange = useCallback(async () => {
        if (!sourceImage) return;

        setIsArranging(true);
        setArrangedImage(null);

        await new Promise(resolve => setTimeout(resolve, 50));

        const paper = paperSizes[selectedPaper];
        const photo = photoSizes[selectedPhoto];
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');

        if (!canvas || !ctx) {
            console.error("Canvas context not found");
            setIsArranging(false);
            return;
        }

        const paperWidthPx = cmToPx(paper.widthCm);
        const paperHeightPx = cmToPx(paper.heightCm);
        const photoWidthPx = cmToPx(photo.widthCm);
        const photoHeightPx = cmToPx(photo.heightCm);
        
        canvas.width = paperWidthPx;
        canvas.height = paperHeightPx;

        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, paperWidthPx, paperHeightPx);
        
        const img = new Image();
        img.src = sourceImage;

        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
        });
        
        const sourceRatio = img.width / img.height;
        const targetRatio = photoWidthPx / photoHeightPx;
        
        let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;

        if (sourceRatio > targetRatio) {
            sWidth = img.height * targetRatio;
            sx = (img.width - sWidth) / 2;
        } else if (sourceRatio < targetRatio) {
            sHeight = img.width / targetRatio;
            sy = (img.height - sHeight) / 2;
        }

        const marginCm = 0.2;
        const marginPx = cmToPx(marginCm);

        const cols = Math.floor(paperWidthPx / (photoWidthPx + marginPx));
        const rows = Math.floor(paperHeightPx / (photoHeightPx + marginPx));
        
        if (cols === 0 || rows === 0) {
            setIsArranging(false);
            return;
        }

        const totalGridWidth = cols * photoWidthPx + (cols - 1) * marginPx;
        const totalGridHeight = rows * photoHeightPx + (rows - 1) * marginPx;

        const startX = (paperWidthPx - totalGridWidth) / 2;
        const startY = (paperHeightPx - totalGridHeight) / 2;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = startX + c * (photoWidthPx + marginPx);
                const y = startY + r * (photoHeightPx + marginPx);
                ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, photoWidthPx, photoHeightPx);
            }
        }
        
        setArrangedImage(canvas.toDataURL('image/jpeg', 0.95));
        setIsArranging(false);

    }, [sourceImage, selectedPaper, selectedPhoto]);
    
    useEffect(() => {
        if(sourceImage) {
            handleArrange();
        }
    }, [sourceImage, handleArrange]);

    const renderDisplay = () => {
        if (isArranging) {
            return (
                <div className="w-full h-full bg-transparent rounded-lg flex flex-col items-center justify-center">
                    <svg className="w-12 h-12 text-blue-500 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="mt-4 text-white">Đang xếp ảnh lên giấy...</p>
                </div>
            );
        }
        if (arrangedImage) {
            return <img src={arrangedImage} alt="Arranged photos for print" className="max-w-full max-h-full object-contain shadow-lg" />;
        }
        return <div className="text-gray-400">Không thể xếp ảnh với kích thước đã chọn.</div>
    };

    return (
        <div className="flex flex-col h-screen bg-[#1e2025] text-gray-300 font-sans">
            <header className="flex-shrink-0 bg-[#262930] border-b border-gray-700">
                <div className="px-8">
                    <nav className="flex space-x-8">
                        <span className="py-4 px-1 border-b-2 border-blue-500 text-white font-semibold cursor-pointer">
                            {batchImages ? 'Chỉnh sửa hàng loạt' : 'Chỉnh sửa một ảnh'}
                        </span>
                    </nav>
                </div>
            </header>
            <div className="flex flex-1 overflow-hidden">
                <aside className="w-[360px] bg-[#262930] p-6 flex-shrink-0 flex flex-col overflow-y-auto">
                    {batchImages && batchImages.length > 0 && (
                        <div className="mb-6">
                            <h2 className="text-lg font-semibold text-white mb-3">Chọn ảnh nguồn</h2>
                            <div className="grid grid-cols-4 gap-2 bg-[#2d3038] p-3 rounded-lg max-h-48 overflow-y-auto">
                                {batchImages.map((image) => image.edited && (
                                    <button
                                        key={image.id}
                                        onClick={() => setSourceImage(image.edited)}
                                        className={`aspect-square rounded-md overflow-hidden transition-all duration-200 focus:outline-none ring-2 ring-offset-2 ring-offset-gray-800 ${
                                            sourceImage === image.edited ? 'ring-blue-500' : 'ring-transparent hover:ring-blue-400'
                                        }`}
                                    >
                                        <img src={image.edited} alt={`Batch image ${image.id}`} className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="bg-[#2d3038] p-6 rounded-lg space-y-6">
                        <h2 className="text-lg font-semibold text-white">Cài đặt xếp ảnh</h2>
                        <div>
                            <label htmlFor="paper-size" className="block text-sm font-medium text-gray-400 mb-2">Khổ giấy in</label>
                            <select 
                                id="paper-size" 
                                value={selectedPaper} 
                                onChange={e => setSelectedPaper(e.target.value as any)} 
                                className="w-full bg-gray-700 border border-gray-600 rounded-md text-white p-3 focus:ring-blue-500 focus:border-blue-500"
                            >
                                {Object.entries(paperSizes).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="photo-size" className="block text-sm font-medium text-gray-400 mb-2">Kích thước ảnh thẻ</label>
                            <select 
                                id="photo-size" 
                                value={selectedPhoto} 
                                onChange={e => setSelectedPhoto(e.target.value as any)} 
                                className="w-full bg-gray-700 border border-gray-600 rounded-md text-white p-3 focus:ring-blue-500 focus:border-blue-500"
                            >
                                {Object.entries(photoSizes).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                            </select>
                        </div>
                        <button 
                            onClick={handleArrange} 
                            disabled={isArranging}
                            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
                        >
                            {isArranging ? 'Đang xếp...' : 'Xếp ảnh'}
                        </button>
                        <button 
                            onClick={onBack}
                            className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-3 px-4 rounded-md transition-colors"
                        >
                           Quay lại
                        </button>
                    </div>

                    {arrangedImage && !isArranging && (
                        <div className="mt-auto pt-6">
                            <a 
                                href={arrangedImage} 
                                download="print-sheet.jpg" 
                                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-md flex items-center justify-center space-x-2"
                            >
                                <DownloadIcon />
                                <span>Tải ảnh về máy</span>
                            </a>
                        </div>
                    )}
                </aside>

                <main className="flex-1 flex items-center justify-center bg-[#2d3038] p-6 overflow-auto">
                    <canvas ref={canvasRef} style={{ display: 'none' }} />
                    {renderDisplay()}
                </main>
            </div>
        </div>
    );
};

export default ArrangePrintView;