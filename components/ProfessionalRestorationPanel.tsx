import React, { useState, useRef } from 'react';
import { type ProfessionalRestorationOptions } from '../types';

interface ProfessionalRestorationPanelProps {
  onImageUpload: (file: File) => void;
  onRestore: (options: ProfessionalRestorationOptions) => void;
  isLoading: boolean;
  originalImage: string | null;
  limitReached: boolean;
}

const restorationPresets = [
    { id: 1, vi: 'Phục chế ảnh cũ, tăng độ nét và làm sáng màu tự nhiên.', en: 'Restore old photos, increase sharpness and brighten natural colors.' },
    { id: 2, vi: 'Tăng chất lượng ảnh scan cũ, giảm mờ, giữ tông màu gốc.', en: 'Enhance old scanned photos, reduce blur, keep original color tones.' },
    { id: 3, vi: 'Khôi phục ảnh gia đình cũ, xóa vết nứt và bổ sung chi tiết rõ ràng.', en: 'Restore old family photos, remove cracks and add clear details.' },
    { id: 4, vi: 'Chỉnh sửa ảnh cũ bị phai màu, cân bằng ánh sáng và màu sắc.', en: 'Edit faded old photos, balance light and color.' },
    { id: 5, vi: 'Loại bỏ vết bẩn và khôi phục màu sắc nguyên bản cho ảnh cũ.', en: 'Remove stains and restore original colors to old photos.' },
    { id: 6, vi: 'Làm sắc nét ảnh cũ, phục hồi chi tiết khuôn mặt và vật thể.', en: 'Sharpen old photos, restore details of faces and objects.' },
    { id: 7, vi: 'Tái tạo ảnh bị nhòe, giữ ánh sáng tự nhiên và màu gốc.', en: 'Recreate blurred photos, keep natural light and original colors.' },
    { id: 8, vi: 'Phục hồi ảnh cũ đơn giản, giảm nhiễu hạt, tăng độ trong trẻo.', en: 'Restore old photos simply, reduce grain, increase clarity.' },
    { id: 9, vi: 'Chỉnh ảnh scan cũ thành ảnh rõ nét, màu sắc cân bằng, dễ nhìn.', en: 'Edit old scanned photos into clear, balanced, easy-to-see photos.' },
    { id: 10, vi: 'Khôi phục ảnh cũ thành bản kỹ thuật số chất lượng cao, giữ phong cách gốc.', en: 'Restore old photos into high-quality digital copies, keep the original style.' },
    { 
        id: 11, 
        vi: 'Phục chế Studio cao cấp (Giữ nền, màu điện ảnh)', 
        en: `TASK: Museum-Grade Photo Restoration & Modernization.
YOUR ROLE: You are an elite digital restoration artist. Your task is to transform an old, potentially damaged photograph (even a photo of a photo) into a pristine, ultra-high-resolution color photograph, while strictly following the Golden Rule of preserving identity.

TARGET AESTHETIC: The final image must emulate the quality of a Phase One XF IQ4 150MP medium format camera. This means ultimate sharpness, maximum dynamic range, beautiful cinematic color rendition, and a subtle "3D pop".

WORKFLOW:
1.  PRE-PROCESSING: If the input is a photo of a photo, automatically detect and isolate the original photograph. Correct perspective, flatten any page curvature, and remove reflections, glare, and any hands or objects holding the photo.

2.  STRUCTURAL REPAIR (Museum-Grade): Meticulously and invisibly repair ALL physical damage: cracks, scratches, stains, dust, folds, and silvering. Completely eliminate paper grain and vintage textures.

3.  SUBJECT RETOUCHING (Subtle & Realistic - OBEY THE GOLDEN RULE):
    -   Skin: Create a radiant, detailed finish. Remove temporary blemishes but retain fine pore texture. Fix uneven skin tones.
    -   Hair: Render hair to be clean, neat, with a natural gloss. Reduce flyaways but keep it looking natural.
    -   Eyes & Teeth: Gently clarify irises and whiten teeth naturally. Avoid over-whitening.

4.  BACKGROUND POLICY (PRESERVE & ENHANCE):
    -   **Keep the Original Background:** DO NOT replace the background.
    -   **Enhance It:** Restore any damage. Colorize it with natural, cinematic, and true-to-life tones that complement the subject. Add depth, expand the dynamic range, and remove paper textures to match the medium format look. Ensure lighting on the background matches the subject.

5.  COLORIZATION & TONE (Cinematic & True-to-Life): Apply full, historically plausible colorization to the entire scene. Apply a balanced, vivid, yet natural color grade. Restore faded colors and remove any discoloration or color casts.

6.  FINAL RENDER (Professional Studio Quality): Apply advanced edge-aware sharpening to achieve ultimate sharpness and reveal fine textures. The final result should be a high-resolution image, indistinguishable from a modern digital studio capture.

STRICT NEGATIVE PROMPT: Avoid these artifacts: changed face, altered expression, different gaze, plastic skin, paper grain, speckles, flat monochrome background, hands holding photo, photo edges visible, glare spots, crooked perspective, color casts, posterization/banding, muddy blacks, oversaturated skin, loss of fine texture, visible damage marks.` 
    }
];

const ProfessionalRestorationPanel: React.FC<ProfessionalRestorationPanelProps> = ({ onImageUpload, onRestore, isLoading, originalImage, limitReached }) => {
  const [options, setOptions] = useState<Omit<ProfessionalRestorationOptions, 'restorationStyle'>>({
    customPrompt: '',
  });
  const [selectedStyle, setSelectedStyle] = useState<string>(restorationPresets[0].en);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onImageUpload(event.target.files[0]);
    }
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleRestoreClick = () => {
    onRestore({
        ...options,
        restorationStyle: selectedStyle
    });
  }

  return (
    <aside className="w-[360px] bg-[#262930] flex-shrink-0 flex flex-col overflow-y-auto">
      <div className="p-4">
        <div className="h-48 w-full bg-gray-700 rounded-md flex items-center justify-center mb-4 overflow-hidden">
          {originalImage ? (
            <img src={originalImage} alt="Uploaded preview" className="object-contain h-full w-full" />
          ) : (
            <p className="text-gray-400">Image Preview</p>
          )}
        </div>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <button onClick={handleUploadClick} className="w-full bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded">
          Tải ảnh lên để phục chế
        </button>
      </div>

      <div className="flex-1 p-4 space-y-4 text-sm">
        <div className="p-4 bg-gray-800/50 rounded-lg">
            <h2 className="text-lg font-semibold text-center text-amber-300">Phục Chế Chuyên Nghiệp</h2>
            <p className="text-xs text-center text-gray-400 mt-2">
                Chọn một phong cách phục chế. AI sẽ xử lý ảnh với chất lượng cao nhất, cam kết <strong>giữ nguyên 100%</strong> khuôn mặt, nụ cười và ánh mắt gốc.
            </p>
        </div>

        <div className="space-y-2 p-3 bg-gray-800/50 rounded-lg">
            <h3 className="text-white font-semibold mb-2 text-center">Chọn Phong Cách Phục Chế</h3>
            {restorationPresets.map((preset) => (
                 <button 
                    key={preset.id}
                    onClick={() => setSelectedStyle(preset.en)}
                    className={`w-full text-left p-3 rounded-md transition-colors text-xs ${selectedStyle === preset.en ? 'bg-amber-600 text-white font-semibold' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}`}
                 >
                    <span className="font-bold">{preset.id}.</span> {preset.vi}
                 </button>
            ))}
        </div>
        
        <div>
            <label className="block mb-2 text-gray-400">Yêu cầu bổ sung (Tùy chọn)</label>
            <textarea 
              value={options.customPrompt} 
              onChange={(e) => setOptions(prev => ({ ...prev, customPrompt: e.target.value }))}
              placeholder="Ví dụ: Làm cho màu áo đậm hơn một chút." 
              className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-gray-300 focus:ring-amber-500 focus:border-amber-500" 
              rows={2} />
        </div>

      </div>
      <div className="p-4 mt-auto border-t border-gray-700">
        <button
          onClick={handleRestoreClick}
          disabled={isLoading || !originalImage || limitReached}
          className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-red-700 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-md transition-colors"
        >
          {isLoading ? 'Đang phục hồi...' : limitReached ? 'Đã đạt giới hạn' : 'Bắt Đầu Phục Hồi Chuyên Nghiệp'}
        </button>
      </div>
    </aside>
  );
};

export default ProfessionalRestorationPanel;
