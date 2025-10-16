import React, { useState, useRef } from 'react';
import { type IdolFaceSwapOptions } from '../types';

interface IdolFaceSwapPanelProps {
  onImageUpload: (file: File) => void;
  onGenerate: (options: IdolFaceSwapOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  generatedImage: string | null;
  limitReached: boolean;
}

const Step: React.FC<{ number: number; title: string; emoji: string; children: React.ReactNode }> = ({ number, title, emoji, children }) => (
    <div className="border-l-2 border-orange-500/50 pl-4 py-2 relative">
        <div className="absolute -left-3 top-2 w-5 h-5 bg-gray-800 border-2 border-orange-500/80 rounded-full flex items-center justify-center text-xs font-bold text-orange-400">{number}</div>
        <h3 className="text-md font-semibold text-orange-300 mb-2">{emoji} BƯỚC {number}: {title}</h3>
        <div className="text-sm text-gray-300 space-y-2">
            {children}
        </div>
    </div>
);

const IdolFaceSwapPanel: React.FC<IdolFaceSwapPanelProps> = ({ onImageUpload, onGenerate, isLoading, originalImage, generatedImage, limitReached }) => {
    const [celebrityName, setCelebrityName] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            onImageUpload(event.target.files[0]);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleGenerateClick = () => {
        if (celebrityName.trim()) {
            onGenerate({ celebrityName });
        }
    };

    return (
        <aside className="w-[380px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
            <div className="p-4 text-center border-b border-gray-700">
                <h2 className="text-white font-bold text-lg">TẠO ẢNH "ĐI ĂN TỐI CÙNG IDOL"</h2>
                <p className="text-orange-300 text-sm mt-1">Bằng AI Chỉ Trong Vài Bước 🍷</p>
            </div>
            
            <div className="flex-1 p-4 space-y-6 text-sm">
                <Step number={1} title="TẢI ẢNH CỦA BẠN LÊN" emoji="📸">
                    <p>Chọn một tấm ảnh rõ mặt, nhìn chính diện là tốt nhất.</p>
                     <div className="h-40 w-full bg-gray-700 rounded-md flex items-center justify-center my-2 overflow-hidden border-2 border-dashed border-gray-500">
                        {originalImage ? (
                            <img src={originalImage} alt="Uploaded preview" className="object-contain h-full w-full" />
                        ) : (
                             <p className="text-gray-400">Xem trước ảnh của bạn</p>
                        )}
                    </div>
                    <input type="file" accept="image/png, image/jpeg, image/webp" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                    <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
                        {originalImage ? 'Tải ảnh khác' : 'Tải ảnh chân dung'}
                    </button>
                </Step>
                
                <Step number={2} title="DÁN CÂU LỆNH “BẢO VỆ BẢN QUYỀN”" emoji="🍷">
                     <p className="p-3 bg-yellow-900/30 text-yellow-300 text-xs rounded-md border border-yellow-700/50">
                        Đây chỉ là ảnh giấc mơ, không phải giống thật 100%, người nổi tiếng sẽ không giống thật, chỉ là một người hơi giống họ.
                    </p>
                </Step>
                
                <Step number={3} title="DÙNG PROMPT CHI TIẾT TẠO ẢNH" emoji="📸">
                    <p>Nhập tên người nổi tiếng bạn muốn dùng để tạo ảnh.</p>
                     <div>
                        <input
                            type="text"
                            value={celebrityName}
                            onChange={(e) => setCelebrityName(e.target.value)}
                            placeholder="VD: Taylor Swift, Sơn Tùng M-TP..."
                            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-orange-500 focus:border-orange-500"
                        />
                    </div>
                </Step>
                
                {generatedImage && !isLoading && (
                    <>
                        <Step number={4} title="TẢI HÌNH VỀ" emoji="🍷">
                            <p>Khi ảnh đã được tạo xong, hãy tải về máy.</p>
                            <a href={generatedImage} download="dinner-scene.jpg" className="w-full mt-2 inline-block text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md">
                                Tải ảnh bối cảnh
                            </a>
                        </Step>
                        
                        <Step number={5} title="GHÉP MẶT MÌNH VÀO" emoji="📸">
                            <p>Tìm trên Google: <code className="bg-gray-800 p-1 rounded-md text-orange-300">remaker ai swap face</code> hoặc truy cập trực tiếp.</p>
                            <a href="https://remaker.ai/face-swap" target="_blank" rel="noopener noreferrer" className="w-full mt-2 inline-block text-center bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md">
                                Truy cập Remaker AI (Miễn phí)
                            </a>
                            <ul className="list-disc list-inside text-xs text-gray-400 mt-2 space-y-1">
                                <li>Nhận credit miễn phí mỗi ngày để sử dụng.</li>
                                <li>Upload <strong>ảnh vừa tạo</strong> và <strong>ảnh chân dung bạn</strong> để ghép mặt vào.</li>
                            </ul>
                            <p className="mt-3 p-3 bg-green-900/30 text-green-300 text-xs rounded-md border border-green-700/50">
                                <strong>🍷 XONG!</strong> Bạn đã có ảnh “ăn tối cùng người nổi tiếng” đúng vibe kỷ niệm 2010 – sang trọng, hoài niệm, siêu thật.
                            </p>
                        </Step>
                    </>
                )}
            </div>

            <div className="p-4 mt-auto border-t border-gray-700">
                <button
                    onClick={handleGenerateClick}
                    disabled={isLoading || !originalImage || !celebrityName.trim() || limitReached}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
                >
                    {isLoading ? 'Đang tạo bối cảnh...' : limitReached ? 'Đã đạt giới hạn' : 'Tạo ảnh bối cảnh ăn tối'}
                </button>
            </div>
        </aside>
    );
};

export default IdolFaceSwapPanel;
