import React, { useState, useRef } from 'react';
import { type FamilyFaceSwapOptions } from '../types';

interface FamilyFaceSwapPanelProps {
  onGenerate: (groupImage: string, faceImages: string[]) => void;
  isLoading: boolean;
  limitReached: boolean;
}

const Uploader: React.FC<{ onUpload: (file: File) => void; children: React.ReactNode }> = ({ onUpload, children }) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            onUpload(event.target.files[0]);
        }
        // Reset input value to allow uploading the same file again
        if (inputRef.current) {
            inputRef.current.value = "";
        }
    };

    const handleClick = () => {
        inputRef.current?.click();
    };

    return (
        <>
            <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                ref={inputRef}
                onChange={handleFileChange}
                className="hidden"
            />
            <div onClick={handleClick} className="cursor-pointer">
                {children}
            </div>
        </>
    );
};


const FamilyFaceSwapPanel: React.FC<FamilyFaceSwapPanelProps> = ({ onGenerate, isLoading, limitReached }) => {
    const [groupImage, setGroupImage] = useState<string | null>(null);
    const [faceImages, setFaceImages] = useState<string[]>([]);
    
    const readAndSetImage = (file: File, setter: (updater: (prev: any) => any) => void) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            setter(prev => {
                const newImage = reader.result as string;
                // For multiple images, append to array. For single, just set it.
                return Array.isArray(prev) ? [...prev, newImage] : newImage;
            });
        };
        reader.readAsDataURL(file);
    };

    const handleGroupImageUpload = (file: File) => readAndSetImage(file, setGroupImage as any);
    const handleFaceImageUpload = (file: File) => readAndSetImage(file, setFaceImages);

    const removeFaceImage = (indexToRemove: number) => {
        setFaceImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    const handleGenerateClick = () => {
        if (groupImage && faceImages.length > 0) {
            onGenerate(groupImage, faceImages);
        }
    };

    return (
        <aside className="w-[420px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
            <div className="p-4 text-center border-b border-gray-700">
                <h2 className="text-white font-bold text-lg">GHÉP MẶT GIA ĐÌNH</h2>
                <p className="text-gray-400 text-sm mt-1">Thay thế khuôn mặt trong ảnh nhóm bằng ảnh chân dung bạn cung cấp</p>
            </div>

            <div className="flex-1 p-4 space-y-4 text-sm">
                <div className="p-4 bg-gray-800/50 rounded-lg space-y-2">
                    <h3 className="text-lg font-bold text-center text-green-400">XIN CHÀO 👋</h3>
                    <ol className="list-decimal list-inside text-gray-300 space-y-2 text-left">
                        <li><strong>Tải lên</strong> bức ảnh gia đình hoặc ảnh nhóm mà bạn muốn chỉnh sửa.</li>
                        <li><strong>Tải lên</strong> một hoặc nhiều ảnh chân dung rõ nét của (các) khuôn mặt.</li>
                        <li>Nhấn nút <strong>GHÉP MẶT</strong> và để AI ghép tất cả khuôn mặt vào ảnh.</li>
                    </ol>
                     <p className="mt-3 p-3 bg-yellow-900/30 text-yellow-300 text-xs rounded-md border border-yellow-700/50">
                        <strong>Lưu ý:</strong> Để có bức ảnh đẹp nhất, hãy tải lên những bức ảnh có chất lượng cao và khuôn mặt nhìn thẳng.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    {/* Group Image Uploader */}
                    <div className="space-y-2">
                        <h3 className="font-semibold text-white text-center">1. TẢI ẢNH NHÓM LÊN</h3>
                        <p className="text-xs text-gray-400 text-center">Chọn ảnh gia đình hoặc bạn bè</p>
                        <Uploader onUpload={handleGroupImageUpload}>
                             <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-500 hover:border-green-500 transition-colors">
                                {groupImage ? (
                                    <img src={groupImage} alt="Group preview" className="object-contain h-full w-full" />
                                ) : (
                                    <span className="text-gray-400 text-center p-2">Nhấn để tải lên</span>
                                )}
                            </div>
                        </Uploader>
                    </div>

                    {/* Face Images Uploader */}
                    <div className="space-y-2">
                         <h3 className="font-semibold text-white text-center">2. TẢI ẢNH CHÂN DUNG LÊN</h3>
                         <p className="text-xs text-gray-400 text-center">Tải ảnh khuôn mặt bạn ưng ý</p>
                         <div className="space-y-2">
                            {faceImages.map((face, index) => (
                                <div key={index} className="relative group">
                                    <img src={face} alt={`Face ${index + 1}`} className="w-full h-auto rounded-md object-cover" />
                                    <button
                                        onClick={() => removeFaceImage(index)}
                                        className="absolute top-1 right-1 bg-red-600/80 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                                        aria-label={`Remove face ${index + 1}`}
                                    >
                                        &times;
                                    </button>
                                </div>
                            ))}
                            <Uploader onUpload={handleFaceImageUpload}>
                                <button className="w-full text-center py-2 px-4 border-2 border-dashed border-gray-500 rounded-md hover:border-green-500 hover:text-green-400 text-gray-400 transition-colors">
                                    + Thêm gương mặt
                                </button>
                            </Uploader>
                         </div>
                    </div>
                </div>

            </div>

            <div className="p-4 mt-auto border-t border-gray-700">
                <button
                    onClick={handleGenerateClick}
                    disabled={isLoading || !groupImage || faceImages.length === 0 || limitReached}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors text-lg"
                >
                    {isLoading ? 'Đang ghép mặt...' : limitReached ? 'Đã đạt giới hạn' : 'GHÉP MẶT'}
                </button>
            </div>
        </aside>
    );
};

export default FamilyFaceSwapPanel;
