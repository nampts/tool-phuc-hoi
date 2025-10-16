import React from 'react';
import { UserIcon, PhotoIcon, SparklesIcon, AdjustmentsHorizontalIcon, SunIcon, UsersIcon, SwatchIcon, Cog6ToothIcon, PaperAirplaneIcon, CubeTransparentIcon, BoltIcon, ViewfinderCircleIcon, FaceSmileIcon, ArrowLeftOnRectangleIcon, QuestionMarkCircleIcon, QueueListIcon } from './icons/Icons';
import { type ToolId, type User } from '../types';

interface SidebarProps {
    activeTool: ToolId;
    onToolChange: (toolId: ToolId) => void;
    currentUser: User | null;
    usageCount: number;
    limit: number | null;
    onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTool, onToolChange, currentUser, usageCount, limit, onLogout }) => {
    const menuItems = [
        { id: 'idPhoto', icon: <UserIcon />, text: 'Chỉnh Sửa Ảnh Thẻ', enabled: true },
        { id: 'idPhotoBatch', icon: <QueueListIcon />, text: 'Chỉnh sửa hàng loạt', enabled: true },
        { id: 'batchColorGrading', icon: <QueueListIcon />, text: 'Chỉnh màu & làm đẹp hàng loạt', enabled: true },
        { id: 'photoRestoration', icon: <PhotoIcon />, text: 'Phục Chế Ảnh Cũ', enabled: true },
        { id: 'professionalRestoration', icon: <SparklesIcon />, text: 'Phục Chế Chuyên Nghiệp', enabled: true },
        { id: 'professionalAIEditing', icon: <SparklesIcon />, text: 'Chỉnh Sửa AI chuyên nghiệp', enabled: true },
        { id: 'cleanBackground', icon: <SparklesIcon />, text: 'Xóa Vật Thể Thông Minh', enabled: true },
        { id: 'backgroundReplacement', icon: <PaperAirplaneIcon />, text: 'Thay Phông Nền', enabled: true },
        { id: 'faceSwap', icon: <FaceSmileIcon />, text: 'AI Hoán Đổi Gương Mặt', enabled: true },
        { id: 'idolFaceSwap', icon: <UsersIcon />, text: 'Ghép ảnh Idol', enabled: true },
        { id: 'wrinkleRemoval', icon: <SparklesIcon />, text: 'Chỉnh sửa nếp nhăn AI', enabled: true },
        { id: 'familyFaceSwap', icon: <UsersIcon />, text: 'Ghép Mặt Ảnh Gia Đình', enabled: true },
        { id: 'sharpen', icon: <BoltIcon />, text: 'Làm Nét Ảnh', enabled: true },
        { id: 'colorGrading', icon: <SwatchIcon />, text: 'Chỉnh Màu Chuyên Nghiệp', enabled: true },
        { id: 'faceExpression', icon: <FaceSmileIcon />, text: 'Chỉnh sửa khuôn mặt & biểu cảm', enabled: true },
        { id: 'filters', icon: <AdjustmentsHorizontalIcon />, text: 'Bộ Lọc Hình Ảnh', enabled: false },
        { id: 'weddingPhoto', icon: <UsersIcon />, text: 'Ảnh Cưới AI', enabled: false },
        { id: 'smartAdjust', icon: <ViewfinderCircleIcon />, text: 'Cân Chỉnh Thông Minh', enabled: false },
        { id: 'lighting', icon: <SunIcon />, text: 'Ánh Sáng', enabled: false },
        { id: 'mockup', icon: <CubeTransparentIcon />, text: 'Tạo Mockup', enabled: false },
        { id: 'settings', icon: <Cog6ToothIcon />, text: 'Cài đặt', enabled: false },
    ];
    
    const planName = currentUser ? currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1) + ' Plan' : '';
    const usageText = limit === null ? 'Không giới hạn' : `${usageCount} / ${limit} ảnh`;

    return (
        <aside className="w-64 bg-[#262930] flex flex-col text-sm text-gray-400">
            <div className="p-4 flex items-center justify-center mb-2 border-b border-gray-700/50">
                <h1 className="text-white font-bold text-lg">LDC DESIGN TOOL</h1>
            </div>
            
            {currentUser && (
                <div className="p-4 my-2 mx-4 border border-gray-700 bg-gray-900/30 rounded-lg">
                    <p className="text-white text-sm font-semibold truncate" title={currentUser.username}>{currentUser.username}</p>
                    <p className="text-xs text-blue-400 capitalize">{planName}</p>
                    <div className="w-full bg-gray-600 rounded-full h-1.5 mt-2">
                      <div className="bg-blue-500 h-1.5 rounded-full" style={{width: `${limit ? (usageCount/limit)*100 : 100}%`}}></div>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 text-right">{usageText}</p>
                </div>
            )}
            
            <nav className="flex-1 space-y-2 p-4 overflow-y-auto">
                {menuItems.filter(item => item.enabled).map((item) => (
                    <a
                        key={item.id}
                        href="#"
                        onClick={(e) => {
                            e.preventDefault();
                            onToolChange(item.id as ToolId);
                        }}
                        className={`flex items-center px-4 py-2 rounded-md transition-colors ${
                            activeTool === item.id
                                ? 'bg-blue-600 text-white'
                                : 'hover:bg-gray-700 hover:text-white'
                        }`}
                    >
                        {item.icon}
                        <span className="ml-3">{item.text}</span>
                    </a>
                ))}
            </nav>
            <div className="mt-auto space-y-2 p-4 border-t border-gray-700/50">
                 <a href="#" onClick={(e) => { e.preventDefault(); onLogout(); }} className="flex items-center px-4 py-2 rounded-md transition-colors hover:bg-gray-700 hover:text-white">
                    <ArrowLeftOnRectangleIcon />
                    <span className="ml-3">Đăng xuất</span>
                </a>
                 <a href="#" className="flex items-center px-4 py-2 rounded-md transition-colors hover:bg-gray-700 hover:text-white">
                    <SunIcon />
                    <span className="ml-3">Giao diện Sáng</span>
                </a>
                <div className="text-xs text-gray-500 pt-2 border-t border-gray-700 text-center">
                    <p>Bản quyền: LDC DESIGN TOOL</p>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;