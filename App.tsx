import React, { useState, useCallback, useContext } from 'react';
import Sidebar from './components/Sidebar';
import ControlsPanel from './components/ControlsPanel';
import BatchControlsPanel from './components/BatchControlsPanel';
import ImageDisplay from './components/ImageDisplay';
import BatchImageDisplay from './components/BatchImageDisplay';
import ArrangePrintView from './components/ArrangePrintView';
import PhotoRestorationPanel from './components/PhotoRestorationPanel';
import FaceSwapPanel from './components/FaceSwapPanel';
import WrinkleRemovalPanel from './components/WrinkleRemovalPanel';
import ProfessionalRestorationPanel from './components/ProfessionalRestorationPanel';
import ProfessionalAIEditingPanel from './components/ProfessionalAIEditingPanel';
import IdolFaceSwapPanel from './components/IdolFaceSwapPanel';
import FamilyFaceSwapPanel from './components/FamilyFaceSwapPanel';
import SharpenPanel from './components/SharpenPanel';
import ColorGradingPanel from './components/ColorGradingPanel';
import FaceExpressionPanel from './components/FaceExpressionPanel';
import BatchColorGradingPanel from './components/BatchColorGradingPanel';
import CleanBackgroundPanel from './components/CleanBackgroundPanel';
import BackgroundReplacementPanel from './components/BackgroundReplacementPanel';
import LoginScreen from './components/LoginScreen';
import { UserContext } from './context/UserContext';
import { type EditingOptions, type RestorationOptions, type FaceSwapOptions, type WrinkleRemovalOptions, type ProfessionalRestorationOptions, type IdolFaceSwapOptions, type BatchImage, type ToolId, type View, type SharpenOptions, type ColorGradingOptions, type FaceExpressionOptions, type BatchColorGradingOptions, type CleanBackgroundOptions, type BackgroundReplacementOptions, type ProfessionalAIEditingOptions } from './types';
import { editImageWithGemini, restoreImage, swapFace, removeWrinklesAndBlemishes, professionalRestoreImage, generateIdolScene, swapFamilyFaces, sharpenImage, gradeImageWithGemini, editFaceAndExpression, gradeAndCorrectImageWithGemini, cleanBackgroundImage, replaceBackground, professionalAIEdit } from './services/geminiService';

const getApiErrorMessage = (error: any): string => {
    const defaultMessage = "Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.";
    if (!error) {
        return defaultMessage;
    }

    let errorMessage = "";
    if (typeof error === 'object' && error !== null) {
        // Look for the specific Gemini error structure first, like {"error": {"code": 429, "message": "..."}}
        if (error.error && typeof error.error === 'object' && error.error.message) {
            errorMessage = `[${error.error.code}] ${error.error.message}`;
        } else if (error.message) { // Standard Error object
            errorMessage = error.message;
        } else {
            // Fallback for other objects
            try {
                errorMessage = JSON.stringify(error);
            } catch {
                errorMessage = String(error);
            }
        }
    } else {
        errorMessage = String(error); // For non-object errors (e.g., strings)
    }

    if (errorMessage.includes('429') || errorMessage.toLowerCase().includes('quota') || errorMessage.toLowerCase().includes('resource_exhausted')) {
        return "Lỗi Giới Hạn Sử Dụng: Bạn đã vượt quá số lượt sử dụng API cho phép. Vui lòng kiểm tra gói dịch vụ và thông tin thanh toán của bạn hoặc thử lại sau. (Error: API Quota Exceeded)";
    }
    
    if (errorMessage.toLowerCase().includes('blocked')) {
        return "Yêu cầu bị chặn: Nội dung của bạn có thể đã vi phạm chính sách an toàn. Vui lòng điều chỉnh yêu cầu của bạn và thử lại. (Error: Request Blocked)";
    }
    
    const truncatedMessage = errorMessage.length > 150 ? `${errorMessage.substring(0, 150)}...` : errorMessage;

    return `Lỗi tạo ảnh: ${truncatedMessage}`;
}

const fileToBase64 = (file: File): Promise<{ base64Data: string, mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const [header, base64Data] = result.split(',');
      const mimeType = header.match(/:(.*?);/)?.[1];
      if (base64Data && mimeType) {
        resolve({ base64Data, mimeType });
      } else {
        reject(new Error("Invalid file format"));
      }
    };
    reader.onerror = error => reject(error);
  });
};

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [initialOriginalImage, setInitialOriginalImage] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [restoredVersions, setRestoredVersions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>('editing');
  const [activeTool, setActiveTool] = useState<ToolId>('idPhoto');
  const [batchImages, setBatchImages] = useState<BatchImage[]>([]);
  
  const userContext = useContext(UserContext);

  if (!userContext) {
      throw new Error("UserContext is not available");
  }

  const { currentUser, hasReachedLimit, incrementUsage, usageCount, limit, logout } = userContext;


  const handleToolChange = (toolId: ToolId) => {
    if (toolId !== activeTool) {
      setActiveTool(toolId);
      // Reset all states
      setInitialOriginalImage(null);
      setOriginalImage(null);
      setEditedImage(null);
      setRestoredVersions([]);
      setError(null);
      setView('editing');
      setBatchImages([]);
    }
  };

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setInitialOriginalImage(result);
      setOriginalImage(result);
      setEditedImage(null); 
      setRestoredVersions([]);
      setError(null);
      if(view !== 'editing') {
        setView('editing');
      }
    };
    reader.readAsDataURL(file);
  };
  
  const handleBatchImageUpload = (files: FileList) => {
    const newImages: BatchImage[] = Array.from(files).map((file, index) => ({
      id: Date.now() + index,
      file,
      original: URL.createObjectURL(file),
      edited: null,
      isLoading: false,
      error: null,
    }));
    setBatchImages(prev => [...prev, ...newImages]);
  };

  const handleRemoveBatchImage = (id: number) => {
    setBatchImages(prev => prev.filter(img => img.id !== id));
  };


  const generateIdPhotoImage = useCallback(async (options: EditingOptions, customPrompt: string, customClothingImage: string | null) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
      setError("Please upload an image first.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
      const base64Data = originalImage.split(',')[1];
      const mimeType = originalImage.split(';')[0].split(':')[1];
      
      const customClothing = customClothingImage ? {
        base64ImageData: customClothingImage.split(',')[1],
        mimeType: customClothingImage.split(';')[0].split(':')[1],
      } : null;

      const result = await editImageWithGemini(base64Data, mimeType, options, customPrompt, customClothing);
      setEditedImage(result);
      incrementUsage(1);

    } catch (e) {
      console.error(e);
      setError(getApiErrorMessage(e));
    } finally {
      setIsLoading(false);
    }

  }, [originalImage, hasReachedLimit, incrementUsage, limit]);
  
  const handleGenerateBatch = useCallback(async (options: EditingOptions, customPrompt: string, customClothingImage: string | null) => {
      if (hasReachedLimit(batchImages.filter(img => !img.edited).length)) {
          setError(`Thao tác này sẽ vượt quá giới hạn ${limit} ảnh cho gói của mình.`);
          return;
      }
      setIsLoading(true); // Global loading for the whole batch process
      setError(null);
      
      const customClothing = customClothingImage ? {
        base64ImageData: customClothingImage.split(',')[1],
        mimeType: customClothingImage.split(';')[0].split(':')[1],
      } : null;

      const imagesToProcess = batchImages.filter(img => !img.edited);
      let successCount = 0;
      
      for (const image of imagesToProcess) {
          if (hasReachedLimit(1)) {
              setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: false, error: 'Đã đạt giới hạn sử dụng' } : img));
              continue;
          }
          setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: true, error: null } : img));

          try {
              const { base64Data, mimeType } = await fileToBase64(image.file);
              const result = await editImageWithGemini(base64Data, mimeType, options, customPrompt, customClothing);
              setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: false, edited: result } : img));
              successCount++;
          } catch (e) {
              console.error(`Error processing image ${image.id}:`, e);
              const errorMessage = getApiErrorMessage(e);
              setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: false, error: errorMessage } : img));
          }
      }
      
      if (successCount > 0) {
        incrementUsage(successCount);
      }

      setIsLoading(false);
  }, [batchImages, hasReachedLimit, incrementUsage, limit]);
  
  const handleBatchColorGrading = useCallback(async (options: BatchColorGradingOptions) => {
      if (hasReachedLimit(batchImages.filter(img => !img.edited).length)) {
          setError(`Thao tác này sẽ vượt quá giới hạn ${limit} ảnh cho gói của mình.`);
          return;
      }
      setIsLoading(true);
      setError(null);
      
      const imagesToProcess = batchImages.filter(img => !img.edited);
      let successCount = 0;
      
      for (const image of imagesToProcess) {
          if (hasReachedLimit(1)) {
              setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: false, error: 'Đã đạt giới hạn sử dụng' } : img));
              continue;
          }
          setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: true, error: null } : img));

          try {
              const { base64Data, mimeType } = await fileToBase64(image.file);
              const result = await gradeAndCorrectImageWithGemini(base64Data, mimeType, options);
              setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: false, edited: result } : img));
              successCount++;
          } catch (e) {
              console.error(`Error processing image ${image.id}:`, e);
              const errorMessage = getApiErrorMessage(e);
              setBatchImages(prev => prev.map(img => img.id === image.id ? { ...img, isLoading: false, error: errorMessage } : img));
          }
      }
      
      if (successCount > 0) {
        incrementUsage(successCount);
      }

      setIsLoading(false);
  }, [batchImages, hasReachedLimit, incrementUsage, limit]);


  const handleRestoreImage = useCallback(async (options: RestorationOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
      setError("Please upload an image first.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
      const base64Data = originalImage.split(',')[1];
      const mimeType = originalImage.split(';')[0].split(':')[1];
      
      const result = await restoreImage(base64Data, mimeType, options);

      setEditedImage(result);
      setRestoredVersions(prev => [...prev, result]);
      incrementUsage(1);

    } catch (e: any) {
      console.error(e);
      setError(getApiErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, hasReachedLimit, incrementUsage, limit]);

  const handleFaceSwap = useCallback(async (options: FaceSwapOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
        const base64Data = originalImage.split(',')[1];
        const mimeType = originalImage.split(';')[0].split(':')[1];
        
        const result = await swapFace(base64Data, mimeType, options);

        setEditedImage(result);
        setRestoredVersions([]);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, hasReachedLimit, incrementUsage, limit]);

  const handleWrinkleRemoval = useCallback(async (options: WrinkleRemovalOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
        const base64Data = originalImage.split(',')[1];
        const mimeType = originalImage.split(';')[0].split(':')[1];
        
        const result = await removeWrinklesAndBlemishes(base64Data, mimeType, options);

        setEditedImage(result);
        setRestoredVersions([]);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, hasReachedLimit, incrementUsage, limit]);

  const handleProfessionalRestoration = useCallback(async (options: ProfessionalRestorationOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
        const base64Data = originalImage.split(',')[1];
        const mimeType = originalImage.split(';')[0].split(':')[1];
        
        const result = await professionalRestoreImage(base64Data, mimeType, options);

        setEditedImage(result);
        setRestoredVersions(prev => [...prev, result]);
        incrementUsage(1);

    } catch (e: any) {
      console.error(e);
      setError(getApiErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, hasReachedLimit, incrementUsage, limit]);

    const handleIdolFaceSwap = useCallback(async (options: IdolFaceSwapOptions) => {
        if (hasReachedLimit(1)) {
            setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
            return;
        }
        setIsLoading(true);
        setError(null);
        setEditedImage(null);
        try {
            const result = await generateIdolScene(options);
            setEditedImage(result);
            incrementUsage(1);
        } catch (e: any) {
            console.error(e);
            setError(getApiErrorMessage(e));
        } finally {
            setIsLoading(false);
        }
    }, [hasReachedLimit, incrementUsage, limit]);
    
    const handleFamilyFaceSwap = useCallback(async (groupImage: string, faceImages: string[]) => {
        if (hasReachedLimit(1)) {
            setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
            return;
        }
        setIsLoading(true);
        setError(null);
        setEditedImage(null);
        setOriginalImage(groupImage); 
        setRestoredVersions([]);

        try {
            const groupImageData = {
                base64: groupImage.split(',')[1],
                mimeType: groupImage.split(';')[0].split(':')[1],
            };
            const faceImagesData = faceImages.map(img => ({
                base64: img.split(',')[1],
                mimeType: img.split(';')[0].split(':')[1],
            }));
            
            const result = await swapFamilyFaces(groupImageData, faceImagesData);
            setEditedImage(result);
            incrementUsage(1);

        } catch (e: any) {
            console.error(e);
            setError(getApiErrorMessage(e));
        } finally {
            setIsLoading(false);
        }
    }, [hasReachedLimit, incrementUsage, limit]);

    const handleSharpenImage = useCallback(async (options: SharpenOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
        const base64Data = originalImage.split(',')[1];
        const mimeType = originalImage.split(';')[0].split(':')[1];
        
        const result = await sharpenImage(base64Data, mimeType, options);

        setEditedImage(result);
        setRestoredVersions([]);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, hasReachedLimit, incrementUsage, limit]);
  
  const handleColorGrading = useCallback(async (options: ColorGradingOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
        const base64Data = originalImage.split(',')[1];
        const mimeType = originalImage.split(';')[0].split(':')[1];
        
        const result = await gradeImageWithGemini(base64Data, mimeType, options);

        setEditedImage(result);
        setRestoredVersions([]);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, hasReachedLimit, incrementUsage, limit]);

  const handleFaceExpressionEdit = useCallback(async (options: FaceExpressionOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    if (!originalImage) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
        const base64Data = originalImage.split(',')[1];
        const mimeType = originalImage.split(';')[0].split(':')[1];
        
        const result = await editFaceAndExpression(base64Data, mimeType, options);

        setEditedImage(result);
        setRestoredVersions([]);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, hasReachedLimit, incrementUsage, limit]);
  
  const handleCleanBackground = useCallback(async (options: CleanBackgroundOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    const imageToProcess = editedImage || originalImage;
    if (!imageToProcess) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
        const base64Data = imageToProcess.split(',')[1];
        const mimeType = imageToProcess.split(';')[0].split(':')[1];
        
        const result = await cleanBackgroundImage(base64Data, mimeType, options);

        setEditedImage(result);
        setRestoredVersions([]);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, editedImage, hasReachedLimit, incrementUsage, limit]);

    const handleBackgroundReplacement = useCallback(async (options: BackgroundReplacementOptions, refinementPrompt?: string) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    const imageToProcess = editedImage || originalImage;
    if (!imageToProcess) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
        const base64Data = imageToProcess.split(',')[1];
        const mimeType = imageToProcess.split(';')[0].split(':')[1];
        
        const result = await replaceBackground(base64Data, mimeType, options, refinementPrompt);

        setEditedImage(result);
        setRestoredVersions([]);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, editedImage, hasReachedLimit, incrementUsage, limit]);

  const handleProfessionalAIEdit = useCallback(async (options: ProfessionalAIEditingOptions) => {
    if (hasReachedLimit(1)) {
        setError(`Bạn đã đạt đến giới hạn sử dụng ${limit} ảnh cho gói của mình.`);
        return;
    }
    const imageToProcess = editedImage || originalImage;
    if (!imageToProcess) {
        setError("Please upload an image first.");
        return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
        const base64Data = imageToProcess.split(',')[1];
        const mimeType = imageToProcess.split(';')[0].split(':')[1];
        
        const result = await professionalAIEdit(base64Data, mimeType, options);

        setEditedImage(result);
        incrementUsage(1);

    } catch (e: any) {
        console.error(e);
        setError(getApiErrorMessage(e));
    } finally {
        setIsLoading(false);
    }
  }, [originalImage, editedImage, hasReachedLimit, incrementUsage, limit]);

  const handleSelectVersion = (imageUrl: string) => {
    setEditedImage(imageUrl);
  };
  
  const renderMainContent = () => {
    if (activeTool === 'idPhotoBatch' || activeTool === 'batchColorGrading') {
        return <BatchImageDisplay 
                    batchImages={batchImages} 
                    onArrangeClick={() => {
                        if (batchImages.some(img => img.edited)) {
                            setView('batch_arranging');
                        }
                    }}
                />;
    }
    
    return (
       <ImageDisplay 
         originalImage={initialOriginalImage || originalImage} 
         editedImage={editedImage}
         isLoading={isLoading}
         showArrangeButton={activeTool === 'idPhoto'} 
         onArrangeClick={() => {
           if (editedImage) {
             setView('arranging');
           }
         }}
         restoredVersions={restoredVersions}
         onSelectVersion={handleSelectVersion}
       />
    );
  }

  if (!currentUser) {
      return <LoginScreen />;
  }

  if (view === 'arranging' && editedImage) {
    return (
      <ArrangePrintView 
        editedImage={editedImage} 
        onBack={() => setView('editing')} 
      />
    );
  }
  
  if (view === 'batch_arranging') {
      const successfulImages = batchImages.filter(img => img.edited);
      if (successfulImages.length > 0) {
          return (
              <ArrangePrintView
                  batchImages={successfulImages}
                  onBack={() => setView('editing')}
              />
          );
      } else {
          setView('editing');
          return null;
      }
  }


  return (
    <div className="flex h-screen bg-[#1e2025] text-gray-300 font-sans">
      <Sidebar 
          activeTool={activeTool} 
          onToolChange={handleToolChange}
          currentUser={currentUser}
          usageCount={usageCount}
          limit={limit}
          onLogout={logout}
      />
      <div className="flex flex-1 overflow-hidden">
        {activeTool === 'idPhoto' && (
          <ControlsPanel onImageUpload={handleImageUpload} onGenerateImage={generateIdPhotoImage} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'idPhotoBatch' && (
            <BatchControlsPanel 
                onGenerateBatch={handleGenerateBatch}
                isLoading={isLoading}
                batchImages={batchImages}
                onBatchImageUpload={handleBatchImageUpload}
                onRemoveBatchImage={handleRemoveBatchImage}
                limitReached={hasReachedLimit(batchImages.filter(i => !i.edited).length || 1)}
            />
        )}
        {activeTool === 'batchColorGrading' && (
            <BatchColorGradingPanel 
                onGenerateBatch={handleBatchColorGrading}
                isLoading={isLoading}
                batchImages={batchImages}
                onBatchImageUpload={handleBatchImageUpload}
                onRemoveBatchImage={handleRemoveBatchImage}
                limitReached={hasReachedLimit(batchImages.filter(i => !i.edited).length || 1)}
            />
        )}
        {activeTool === 'photoRestoration' && (
          <PhotoRestorationPanel onImageUpload={handleImageUpload} onRestore={handleRestoreImage} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'professionalRestoration' && (
          <ProfessionalRestorationPanel onImageUpload={handleImageUpload} onRestore={handleProfessionalRestoration} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'professionalAIEditing' && (
          <ProfessionalAIEditingPanel
            onImageUpload={handleImageUpload}
            originalImage={originalImage}
            onGenerate={handleProfessionalAIEdit}
            isLoading={isLoading}
            limitReached={hasReachedLimit(1)}
          />
        )}
        {activeTool === 'cleanBackground' && (
            <CleanBackgroundPanel 
                onImageUpload={handleImageUpload} 
                onGenerate={handleCleanBackground} 
                isLoading={isLoading} 
                originalImage={originalImage}
                editedImage={editedImage}
                limitReached={hasReachedLimit(1)} 
            />
        )}
         {activeTool === 'backgroundReplacement' && (
            <BackgroundReplacementPanel
                onImageUpload={handleImageUpload} 
                onGenerate={handleBackgroundReplacement} 
                isLoading={isLoading} 
                originalImage={originalImage}
                editedImage={editedImage}
                limitReached={hasReachedLimit(1)} 
            />
        )}
        {activeTool === 'faceSwap' && (
          <FaceSwapPanel onImageUpload={handleImageUpload} onGenerate={handleFaceSwap} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'idolFaceSwap' && (
          <IdolFaceSwapPanel 
            onImageUpload={handleImageUpload} 
            onGenerate={handleIdolFaceSwap} 
            isLoading={isLoading} 
            originalImage={originalImage}
            generatedImage={editedImage}
            limitReached={hasReachedLimit(1)}
           />
        )}
        {activeTool === 'wrinkleRemoval' && (
            <WrinkleRemovalPanel onImageUpload={handleImageUpload} onGenerate={handleWrinkleRemoval} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'familyFaceSwap' && (
            <FamilyFaceSwapPanel onGenerate={handleFamilyFaceSwap} isLoading={isLoading} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'sharpen' && (
            <SharpenPanel onImageUpload={handleImageUpload} onGenerate={handleSharpenImage} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'colorGrading' && (
            <ColorGradingPanel onImageUpload={handleImageUpload} onGenerate={handleColorGrading} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        {activeTool === 'faceExpression' && (
            <FaceExpressionPanel onImageUpload={handleImageUpload} onGenerate={handleFaceExpressionEdit} isLoading={isLoading} originalImage={originalImage} limitReached={hasReachedLimit(1)} />
        )}
        <main className="flex-1 flex flex-col bg-[#2d3038] p-6 items-center justify-center overflow-auto">
           {error && <div className="bg-red-500 text-white p-4 rounded-md mb-4 max-w-xl text-center">{error}</div>}
           {renderMainContent()}
        </main>
      </div>
    </div>
  );
};

export default App;