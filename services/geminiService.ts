import { GoogleGenAI, Modality } from "@google/genai";
import { type EditingOptions, type RestorationOptions, type RestorationModes, type FaceSwapOptions, type WrinkleRemovalOptions, type ProfessionalRestorationOptions, type IdolFaceSwapOptions, FamilyFaceSwapOptions, type SharpenOptions, type ColorGradingOptions, type FaceExpressionOptions, type BatchColorGradingOptions, type CleanBackgroundOptions, type BackgroundReplacementOptions, type ProfessionalAIEditingOptions } from '../types';

const EDIT_MODEL_NAME = 'gemini-2.5-flash-image';
const GENERATE_MODEL_NAME = 'imagen-4.0-generate-001';


const colorMap: { [key: string]: string } = {
  'Xanh': 'blue',
  'Trắng': 'white',
  'Xám': 'gray'
};

const clothingMap: { [key: string]: string } = {
  'Sơ mi trắng': 'white dress shirt',
  'Sơ mi xanh': 'blue dress shirt',
  'Sơ mi đen': 'black dress shirt',
  'Sơ mi caro': 'plaid dress shirt',
  'Vest đen': 'black suit vest',
  'Vest xanh navy': 'navy blue suit vest',
  'Vest xám': 'gray suit vest',
  'Vest kèm cà vạt': 'suit vest with a tie',
  'Áo dài trắng': 'white traditional Vietnamese Ao Dai',
  'Áo dài hồng': 'pink traditional Vietnamese Ao Dai',
};

interface CustomClothing {
    base64ImageData: string;
    mimeType: string;
}

const buildGoldenRule = (): string => `--- THE GOLDEN RULE: IDENTITY IS SACROSANCT ---
**THIS IS THE MOST IMPORTANT INSTRUCTION. IT OVERRIDES ALL OTHERS. FAILURE TO FOLLOW THIS RULE MEANS THE ENTIRE TASK IS A FAILURE.**
You MUST preserve the person's original identity with 100% accuracy. This includes:
- **Facial Structure:** DO NOT change the shape of the face, jawline, chin, forehead, or cheeks.
- **Facial Features:** DO NOT alter the size, shape, or position of the eyes, nose, lips, or ears.
- **Expression & Gaze:** DO NOT change the person's smile, expression, or the direction of their gaze. If they are looking left, they must remain looking left.
- **Unique Features:** DO NOT remove permanent features like moles, scars, or distinct freckles.
The person in the output image MUST be instantly and perfectly recognizable as the person in the input image. All other instructions are secondary to this rule.`;


function buildPrompt(options: EditingOptions, customPrompt: string, hasCustomClothing: boolean): string {
    const backgroundColor = colorMap[options.background] || options.background.toLowerCase();
    
    let imageRoles = ['- **Image 1 (Required):** The person to be edited.'];
    if (hasCustomClothing) {
        imageRoles.push('- **Image 2 (Optional):** The clothing to be applied.');
    }

    const promptParts = [
        buildGoldenRule(),
        '\n--- INPUT IMAGE ROLES ---',
        ...imageRoles,
        '\n--- TASK: PROFESSIONAL ID PHOTO EDITING ---',
        'With the Golden Rule in mind, your task is to professionally edit an ID photo based on the following specifications.'
    ];

    // Clothing
    if (hasCustomClothing) {
        promptParts.push(
            '- **Clothing:** This is a high-priority task. You are given the person (Image 1) and an image of clothing (Image 2). Your task is to apply the clothing from Image 2 onto the person in Image 1.',
            '  - **Step 1: Identify Subject:** In Image 1, accurately identify the person\'s torso, shoulders, and neck.',
            '  - **Step 2: Isolate Garment:** In Image 2, cleanly and precisely isolate the clothing item from its background.',
            '  - **Step 3: Fit Garment:** Realistically fit the isolated clothing onto the person. You MUST proportionally scale the garment to fit the person\'s body. Carefully align it to their neck and shoulders. The collar should look natural. The clothing must be warped and draped subtly to match the person\'s posture. The final result should look like the person is actually wearing the clothing for an official ID photo.',
            '  - **IMPORTANT:** This edit applies ONLY from the neck down. The head and neck are untouchable.'
        );
    } else if (options.clothing === 'Giữ nguyên') {
        promptParts.push('- **Clothing:** Keep the original clothing. Do not change it.');
    } else {
        const clothingInstruction = clothingMap[options.clothing] || options.clothing;
        promptParts.push(
            `- **Clothing:** Your task is to replace the clothing on the person in the provided image (Image 1).`,
            `  - **Step 1: LOCK IDENTITY:** Identify the person's head and neck. These are immutable. You MUST NOT change their face, expression, head shape, or skin tone as per the Golden Rule.`,
            `  - **Step 2: RENDER NEW GARMENT:** From the neck down, digitally render a new garment: a professional '${clothingInstruction}'.`,
            `  - **Step 3: FIT PERFECTLY:** Seamlessly fit this new garment onto the person's body. It must match their original posture, shoulder width, and the existing lighting. The collar area must look completely natural.`,
            `  - **VERIFICATION:** The output MUST be the SAME person, just wearing different clothes.`
        );
    }

    // Hairstyle
    if (options.hairstyle === 'Giữ nguyên') {
        promptParts.push('- **Hairstyle:** Keep the original hairstyle. Do not change it.');
    } else {
        promptParts.push(`- **Hairstyle:** Change the hairstyle to "${options.hairstyle}". The new hair must fit the original, UNCHANGED head shape. Do not alter the forehead, hairline position on the skin, or face shape.`);
    }
    
    // Background
    promptParts.push(`- **Background:** Replace the background with a solid, professional ${backgroundColor} color.`);

    // Other edits
    promptParts.push(
        `- **Skin Retouching:** Slightly reduce minor blemishes or wrinkles. Level: ${options.beautifySkin}%. IMPORTANT: This MUST NOT alter the skin texture, skin tone, moles, or core facial features.`,
        `- **Brightness:** Adjust overall image brightness and contrast for a clear, professional look. Level: ${options.brightness}%.`,
    );

    promptParts.push(`- **Final Quality:** Ensure the image is sharp, high-resolution, and suitable for an official ID.`);
    
    // Custom prompt
    if (customPrompt) {
        promptParts.push(`\n- **User's Special Request:** "${customPrompt}". Apply this request ONLY IF it does not conflict with the GOLDEN RULE of preserving identity.`);
    }
    
    // Final verification step
    promptParts.push(
        '\n--- FINAL CHECK ---',
        'Before you generate the image, double-check: Is the face in your planned output IDENTICAL to the original, according to the Golden Rule? If not, start over and obey the rule.'
    );

    return promptParts.join('\n');
}

export async function editImageWithGemini(
    base64ImageData: string,
    mimeType: string,
    options: EditingOptions,
    customPrompt: string,
    customClothingImage: CustomClothing | null
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = buildPrompt(options, customPrompt, !!customClothingImage);

    const personImagePart = {
        inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
        },
    };

    const imageParts = [
        personImagePart,
    ];

    if (customClothingImage) {
        const clothingImagePart = {
            inlineData: {
                data: customClothingImage.base64ImageData,
                mimeType: customClothingImage.mimeType,
            },
        };
        imageParts.push(clothingImagePart);
    }
    
    const textPart = {
        text: prompt,
    };

    const parts = [...imageParts, textPart];

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: parts,
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No image found in the Gemini API response. The model did not return any image or text.");
}

function buildStudioRestorationPrompt(customPrompt: string): string {
    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: MUSEUM-GRADE PHOTO RESTORATION & MODERNIZATION ---',
        '**YOUR ROLE:** You are an elite digital restoration artist. Your task is to transform an old, potentially damaged photograph into a pristine, ultra-high-resolution color photograph, while strictly following the Golden Rule.',
        '**TARGET AESTHETIC:** The final image should have the look and quality of a modern, professional studio portrait shot on a high-end medium format digital camera. This means ultimate sharpness, maximum dynamic range, beautiful cinematic color rendition, and a subtle "3D pop". Do not emulate a specific camera model, but capture this overall aesthetic.',
        '\n--- WORKFLOW & PROCESSING CHAIN ---',
        '**1. PRE-PROCESSING (AUTOMATED):**',
        '   - **Isolate Subject:** Detect the original photograph within the input image (e.g., if it\'s a photo of a photo). Automatically crop, correct perspective, and flatten any page curvature. Remove reflections, glare, and any hands or objects holding the photo.',
        '**2. STRUCTURAL REPAIR (MUSEUM-GRADE):**',
        '   - **Damage Removal:** Meticulously and invisibly repair ALL physical damage. This includes cracks, scratches, stains, dust, folds, and silvering.',
        '   - **Texture Removal:** Completely eliminate paper grain, speckles, and other vintage photo textures. The final image should be clean.',
        '**3. SUBJECT RETOUCHING (SUBTLE & REALISTIC - OBEY THE GOLDEN RULE):**',
        '   - **Skin:** Create a radiant, detailed finish. Remove temporary blemishes completely but retain fine pore texture (AVOID a plastic look). Fix uneven skin tones for a uniform, subtle glow.',
        '   - **Hair:** Render hair to be clean, neat, with a natural gloss. Reduce flyaways but keep it looking natural.',
        '   - **Eyes & Teeth:** Gently clarify irises and whiten teeth naturally. AVOID over-whitening or exaggerated colors.',
        '**4. BACKGROUND POLICY: PRESERVE & ENHANCE:**',
        '   - **Keep Original Background:** DO NOT replace the background.',
        '   - **Enhance It:** Restore any damage to the background. Colorize it with natural, cinematic, and true-to-life tones that complement the subject. Add depth and expand the dynamic range to match the medium format look. Ensure lighting on the background matches the subject.',
        '**5. COLORIZATION & TONE (CINEMATIC & TRUE-TO-LIFE):**',
        '   - **Apply to Entire Photo:** Colorize the entire scene.',
        '   - **Color Grading:** Apply a balanced, vivid, yet natural color grade. Restore faded colors and remove any discoloration or color casts. The overall tone should be true-to-life with medium contrast and a cinematic roll-off in the highlights and shadows.',
        '**6. FINAL RENDER (PROFESSIONAL STUDIO QUALITY):**',
        '   - **Sharpness & Detail:** Apply advanced edge-aware sharpening to achieve ultimate sharpness and reveal fine textures (e.g., fabric weave in clothing). The result should have the characteristic "3D pop" of a medium format image.',
    ];

    if (customPrompt) {
        promptParts.push(
            '\n--- ADDITIONAL INSTRUCTIONS ---',
            `**User's Special Request:** "${customPrompt}". Apply this request ONLY IF it does not conflict with the GOLDEN RULE.`
        );
    }

    promptParts.push(
        '\n--- STRICT NEGATIVE PROMPT (AVOID THESE ARTIFACTS) ---',
        'changed face, altered expression, different gaze, plastic skin, paper grain, speckles, flat monochrome background, hands holding photo, photo edges visible, glare spots, crooked perspective, color casts, posterization/banding, muddy blacks, oversaturated skin, loss of fine texture, visible damage marks.'
    );

    return promptParts.join('\n');
}


function buildAdvancedRestorationPrompt(options: RestorationOptions): string {
    const { prompt, modes, quality } = options;
    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: PROFESSIONAL PHOTO RESTORATION ---',
        '**ROLE:** You are an expert digital restoration artist. Your goal is to restore a vintage photograph with precision, respecting the user\'s specific requests, while strictly following the Golden Rule.',
        '\n--- USER-REQUESTED RESTORATION TASKS ---',
        'Follow these steps in order based on the user\'s selections:'
    ];

    let taskCount = 1;
    if (modes.removeScratches) {
        promptParts.push(`**${taskCount++}. Remove Scratches & Damage:** Meticulously heal all physical damage. Eliminate scratches, dust, stains, tears, and creases seamlessly. Your repair work must be invisible.`);
    }
    if (modes.sharpen) {
        let sharpeningDescription;
        if (quality <= 33) {
            sharpeningDescription = 'Apply a subtle and gentle sharpening to slightly improve clarity without introducing artifacts.';
        } else if (quality <= 66) {
            sharpeningDescription = 'Apply a moderate, balanced sharpening to bring out fine details and create a clear, crisp result.';
        } else {
            sharpeningDescription = 'Apply a strong, high-definition sharpening. Intelligently reconstruct lost information to achieve a DSLR-quality finish with maximum detail.';
        }
        promptParts.push(`**${taskCount++}. Sharpen Details (Làm rõ chi tiết):** Upscale the image resolution. ${sharpeningDescription} Define individual strands of hair, clarify skin texture, and bring focus to the eyes.`);
    }
    if (modes.colorize) {
        promptParts.push(`**${taskCount++}. Colorize Black & White Photo (Tô màu):** The input image is black and white. Apply full, realistic, and historically plausible colors. Pay special attention to creating authentic skin tones.`);
    }
    if (modes.restoreColors) {
        promptParts.push(`**${taskCount++}. Restore Faded Colors (Hồi phục màu phai):** The photo has faded, washed-out, or discolored patches. Analyze the remnants of color and restore them to their original vibrancy. Remove any color cast (e.g., yellowing) and balance the tones to look natural and lifelike.`);
    }

    if (taskCount === 1) { // No modes selected
        promptParts.push("The user has not selected a specific task. Analyze the image and perform a general high-quality restoration, focusing on clarity and cleaning up minor imperfections, while fully preserving the original colors and composition.");
    }
    
    if (prompt) {
        promptParts.push(`\n--- ADDITIONAL INSTRUCTIONS ---`, `**User's Special Request:** "${prompt}". Apply this request ONLY IF it does not conflict with the GOLDEN RULE of preserving identity.`);
    }

    promptParts.push(
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- **Quality:** The final output must be a high-resolution, photorealistic image. It must be free of any AI-generated artifacts, glitches, or unnatural textures (like waxy skin).',
        '- **Fidelity:** The person in the output image must be IDENTICAL to the person in the original image. This is the most important rule and must not be broken.'
    );

    return promptParts.join('\n');
}

export async function restoreImage(
    base64ImageData: string,
    mimeType: string,
    options: RestorationOptions
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = options.isStudioMode 
        ? buildStudioRestorationPrompt(options.prompt)
        : buildAdvancedRestorationPrompt(options);

    const imagePart = {
        inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
        },
    };
    
    const textPart = {
        text: prompt,
    };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        // This can happen if the response was blocked for safety or other reasons.
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    // If we reached here, no image was found in the parts.
    // Check for a text response which might explain why.
    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No restored image found in the Gemini API response. The model did not return any image or text.");
}

function buildFaceSwapPrompt(options: FaceSwapOptions): string {
    const { style, context, angle, lighting, aspectRatio } = options;

    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: CREATIVE PORTRAIT GENERATION ---',
        '**YOUR ROLE:** You are a master digital artist. Your primary task is to generate a new, creative, and high-quality image featuring a person whose face is an exact, high-fidelity replica of the person in the provided input image, as mandated by the Golden Rule. The generated image must strictly adhere to the user\'s creative direction below.',
        '\n--- CREATIVE BRIEF ---',
        `1.  **ARTISTIC STYLE:** Create the image in the style of: "${style}".`,
        `2.  **SETTING & CONTEXT:** Place the person in the following scene: "${context}".`,
        `3.  **CAMERA & COMPOSITION:** The image should be framed with a "${angle}" shot.`,
        `4.  **LIGHTING SCHEME:** Illuminate the scene with "${lighting}" lighting.`,
        `5.  **ASPECT RATIO:** The final image must have a "${aspectRatio}" aspect ratio.`,
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- **Cohesion:** All elements (person, style, context, lighting) must blend seamlessly into a single, cohesive artwork.',
        '- **Quality:** The output must be a high-resolution, photorealistic or artistically styled image, free of AI artifacts.',
        '- **Fidelity:** Re-confirm that the face in your output is identical to the face in the provided photograph before finalizing. Any deviation from the Golden Rule is a failure.',
        '\n--- NEGATIVE PROMPT (AVOID THESE) ---',
        'distorted face, changed facial features, cartoonish representation (unless style is explicitly cartoonish), mismatched lighting, blurry background, low resolution.'
    ];

    return promptParts.join('\n');
}

export async function swapFace(
    base64ImageData: string,
    mimeType: string,
    options: FaceSwapOptions
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildFaceSwapPrompt(options);

    const faceImagePart = {
        inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
        },
    };
    
    const textPart = {
        text: prompt,
    };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [faceImagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No generated image found in the Gemini API response.");
}

function buildWrinkleRemovalPrompt(options: WrinkleRemovalOptions): string {
    const { brightness, blemishRemoval } = options;

    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: PROFESSIONAL PORTRAIT RETOUCHING ---',
        '**YOUR ROLE:** You are a high-end digital retoucher. Your task is to subtly enhance a portrait based on specific user settings, while strictly obeying the Golden Rule of identity preservation.',
        '\n--- EDITING INSTRUCTIONS ---',
        'Apply the following adjustments sequentially and subtly:',
    ];

    // 1. Brightness Adjustment
    if (brightness > 50) {
        const brightnessLevel = ((brightness - 50) / 50) * 100; // Scale 51-100 to 2-100% increase
        promptParts.push(
            `**1. Brightness Adjustment (Tăng sáng):**`,
            `- Increase the overall brightness/exposure of the image by approximately ${Math.round(brightnessLevel)}%.`,
            `- This should be a clean lift in brightness only. DO NOT alter the contrast, color balance, or saturation. The goal is simply a brighter version of the original image's lighting.`
        );
    } else if (brightness < 50) {
        const brightnessLevel = ((50 - brightness) / 50) * 100; // Scale 49-0 to 2-100% decrease
         promptParts.push(
            `**1. Brightness Adjustment (Giảm sáng):**`,
            `- Decrease the overall brightness/exposure of the image by approximately ${Math.round(brightnessLevel)}%.`,
            `- This should be a clean reduction in brightness only. DO NOT alter the contrast, color balance, or saturation.`
         );
    } else {
         promptParts.push(
            `**1. Brightness Adjustment:**`,
            `- Keep the original brightness. No changes to exposure are needed.`
         );
    }

    // 2. Blemish & Wrinkle Removal
    if (blemishRemoval > 0) {
        promptParts.push(
            `**2. Skin Retouching (Cà mụn & Xóa nhăn):**`,
            `- Your task is to perform high-fidelity skin cleanup. The intensity of this effect should be at ${blemishRemoval}%.`,
            `- **Blemishes:** Carefully remove temporary skin imperfections such as pimples, acne, blackheads, and minor redness.`,
            `- **Wrinkles:** Subtly soften the appearance of fine lines and wrinkles, particularly around the eyes and mouth. Do not remove them completely, just reduce their prominence.`,
            `- **CRITICAL:** You MUST preserve the natural skin texture. The result must not look plastic, blurry, or overly smoothed. Retain pores and the natural character of the skin.`,
            `- Permanent features like moles, beauty marks, and scars MUST NOT be removed.`
        );
    } else {
        promptParts.push(
            `**2. Skin Retouching:**`,
            `- Do not perform any skin retouching. Keep the original skin texture, blemishes, and wrinkles.`
        );
    }

    promptParts.push(
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- **No Other Changes:** Do not change the background, clothing, hair, or any other aspect of the image not specified above.',
        '- **Quality:** The output must be a high-resolution, photorealistic image, free of any AI artifacts.',
        '- **Fidelity:** Re-confirm that your output perfectly follows the Golden Rule before finalizing. Any deviation is a failure.'
    );

    return promptParts.join('\n');
}

export async function removeWrinklesAndBlemishes(
    base64ImageData: string,
    mimeType: string,
    options: WrinkleRemovalOptions
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = buildWrinkleRemovalPrompt(options);

    const imagePart = {
        inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
        },
    };
    
    const textPart = {
        text: prompt,
    };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildProfessionalRestorationPrompt(options: ProfessionalRestorationOptions): string {
    const { restorationStyle, customPrompt } = options;
    
    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: PROFESSIONAL PHOTO RESTORATION ---',
        '**YOUR ROLE:** You are an expert digital restoration artist. Your goal is to restore a vintage photograph with precision, respecting the user\'s specific request, while strictly following the Golden Rule.',
        `\n--- USER-REQUESTED RESTORATION STYLE ---`,
        `**Primary Goal:** ${restorationStyle}`
    ];
    
    if (customPrompt) {
        promptParts.push(
            `\n--- ADDITIONAL INSTRUCTIONS ---`,
            `**User's Special Request:** "${customPrompt}". Apply this request ONLY IF it does not conflict with the GOLDEN RULE of preserving identity.`
        );
    }

    promptParts.push(
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- **Quality:** The final output must be a high-resolution, photorealistic image. It must be free of any AI-generated artifacts, glitches, or unnatural textures (like waxy skin).',
        '- **Fidelity:** The person in the output image must be IDENTICAL to the person in the original image. This is the most important rule and must not be broken.'
    );

    return promptParts.join('\n');
}

export async function professionalRestoreImage(
    base64ImageData: string,
    mimeType: string,
    options: ProfessionalRestorationOptions
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildProfessionalRestorationPrompt(options);

    const imagePart = {
        inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
        },
    };
    
    const textPart = {
        text: prompt,
    };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildIdolDinnerScenePrompt(options: IdolFaceSwapOptions): string {
    const { celebrityName } = options;
    return `Create a high-resolution, photorealistic image designed to be a template for a creative face-swap.
**Scene:** An elegant and intimate dinner setting at a luxurious restaurant at night. A table for two is beautifully set with candles, casting a warm, romantic glow.
**Subject:** One person is seated at the table, looking warmly towards the camera with a welcoming expression. The seat opposite them is empty, as if waiting for the viewer. The person should be an attractive, original character dressed in sophisticated evening wear.
**Inspiration (DO NOT COPY):** The overall style, fashion, and glamour should be inspired by a famous public figure like "${celebrityName}", but it is critical that you **DO NOT** create a likeness or replica of this person. The generated person must be an entirely new, fictional individual.
**Style:** Cinematic, nostalgic, and dream-like with soft, flattering lighting. The mood is romantic and aspirational.
**Final Output:** A high-quality digital photograph, aspect ratio 3:4.`;
}

export async function generateIdolScene(options: IdolFaceSwapOptions): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildIdolDinnerScenePrompt(options);

    const response = await ai.models.generateImages({
        model: GENERATE_MODEL_NAME,
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '3:4',
        },
    });

    if (!response.generatedImages || response.generatedImages.length === 0) {
        throw new Error("The API failed to generate an image for the idol scene.");
    }
    
    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64ImageBytes}`;
}

function buildFamilyFaceSwapPrompt(faceCount: number): string {
    return `--- TASK: GROUP PHOTO FACE SWAP ---
**YOUR ROLE:** You are an expert photo editor specializing in compositing.
**INPUT:** You will receive multiple images. The VERY FIRST image is the 'target group photo'. All subsequent ${faceCount} images are the 'source faces'.
**PRIMARY GOAL:** Replace the faces of the people in the 'target group photo' with the provided 'source faces'.

--- STRICT RULES ---
1.  **PRESERVE THE TARGET PHOTO:** The final output image MUST use the 'target group photo' as the base. You are NOT generating a new scene. You must keep the original background, lighting, clothing, hair, bodies, and poses from the 'target group photo' with 100% accuracy.
2.  **SEAMLESS INTEGRATION:** The 'source faces' must be seamlessly blended onto the bodies in the 'target group photo'. You must meticulously match the lighting, shadows, skin tone, and head angle of the original subjects.
3.  **FACE MAPPING LOGIC:**
    *   Identify all faces in the 'target group photo'.
    *   Replace each identified face with one of the 'source faces'.
    *   If the number of 'source faces' (${faceCount}) is less than the number of people in the 'target group photo', you must intelligently and realistically reuse the 'source faces' for the remaining people.
4.  **NO OTHER CHANGES:** Do not alter anything other than the faces. The final image should look like a real, single photograph where the people simply have different faces.

--- FINAL CHECK ---
Before generating, verify that your plan is to edit the *original group photo* and not create a new one. The only change should be the faces themselves.`;
}

export async function swapFamilyFaces(
    groupImage: { base64: string, mimeType: string },
    faceImages: { base64: string, mimeType: string }[]
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildFamilyFaceSwapPrompt(faceImages.length);
    
    const textPart = { text: prompt };

    const groupImagePart = {
        inlineData: {
            data: groupImage.base64,
            mimeType: groupImage.mimeType,
        },
    };

    const faceImageParts = faceImages.map(face => ({
        inlineData: {
            data: face.base64,
            mimeType: face.mimeType,
        },
    }));

    const parts = [textPart, groupImagePart, ...faceImageParts];

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: parts,
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}


function buildSharpenPrompt(options: SharpenOptions): string {
    const { sharpenLevel } = options;

    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: HIGH-FIDELITY IMAGE SHARPENING ---',
        '**YOUR ROLE:** You are an expert image processing AI. Your ONLY task is to increase the sharpness and clarity of the provided image according to the specified level, while strictly obeying the Golden Rule of identity preservation.',
        '\n--- SHARPENING INSTRUCTIONS ---',
    ];

    let sharpeningDescription;
    if (sharpenLevel <= 0) {
        sharpeningDescription = 'No sharpening is required. Return the original image.';
    } else if (sharpenLevel <= 33) {
        sharpeningDescription = 'Apply a subtle and gentle sharpening. Slightly improve edge clarity and fine details without introducing any visible artifacts or over-sharpening.';
    } else if (sharpenLevel <= 66) {
        sharpeningDescription = 'Apply a moderate, balanced sharpening. Bring out fine textures (like in fabric or hair) and create a clear, crisp result. Focus on enhancing edges naturally without creating halos.';
    } else {
        sharpeningDescription = 'Apply a strong, high-definition sharpening. Intelligently enhance micro-contrast and reconstruct fine details to achieve a DSLR-quality finish with maximum clarity. Be aggressive but avoid unnatural artifacts.';
    }
    
    promptParts.push(`**1. Sharpening Level (${sharpenLevel}%):** ${sharpeningDescription}`);

    promptParts.push(
        '\n--- STRICTLY FORBIDDEN CHANGES ---',
        '- DO NOT change colors, brightness, contrast, or saturation.',
        '- DO NOT alter the background or any objects in the scene.',
        '- DO NOT crop or change the aspect ratio.',
        '- DO NOT perform any other edits, enhancements, or artistic stylizations.',
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- The output must be the same image, just sharper.',
        '- The output must be high-resolution and free of processing artifacts.',
        '- Re-confirm that your output perfectly follows the Golden Rule before finalizing. Any deviation is a failure.'
    );

    return promptParts.join('\n');
}

export async function sharpenImage(
    base64ImageData: string,
    mimeType: string,
    options: SharpenOptions
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildSharpenPrompt(options);

    const imagePart = {
        inlineData: {
            data: base64ImageData,
            mimeType: mimeType,
        },
    };
    
    const textPart = {
        text: prompt,
    };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildPortraitRetouchingPrompt(options: ColorGradingOptions): string {
    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: PROFESSIONAL PORTRAIT RETOUCHING ---',
        '**YOUR ROLE:** You are a high-end digital retoucher. Your task is to subtly enhance a portrait based on specific user settings, while strictly obeying the Golden Rule of identity preservation.',
    ];

    if (options.category && options.category !== 'All') {
        const categoryMap = {
            'Nam': 'an adult male',
            'Nữ': 'an adult female',
            'Baby': 'a baby or young child',
            'Già': 'an elderly person',
        };
        const category = options.category as keyof typeof categoryMap;
        promptParts.push(`**SUBJECT CONTEXT:** The person in the photo is likely ${categoryMap[category]}. Please apply the edits in a way that is age and gender appropriate.`);
    }

    promptParts.push('\n--- EDITING INSTRUCTIONS ---', 'Apply the following adjustments sequentially and subtly. Preserve natural skin texture at all costs.');

    let editCount = 0;
    const addEdit = (description: string) => {
        editCount++;
        promptParts.push(`**${editCount}. ${description}**`);
    };

    if (options.removeBlemishes) addEdit('Remove Blemishes (Face & Body):** Carefully remove temporary skin imperfections such as pimples, acne, blackheads, minor redness, and spots from the face and any visible body parts (e.g., neck, shoulders). Permanent features like moles, beauty marks, and scars MUST NOT be removed.');
    if (options.neutralizeColorCast) addEdit('Neutralize Skin Color Cast (Face):** Analyze the skin tones on the face. If there is an unnatural color cast (e.g., too red, yellow, or green), neutralize it to achieve a natural, balanced skin tone. This should not change the person\'s inherent skin color, only correct lighting or camera inaccuracies.');
    if (options.evenSkinTone) addEdit('Even Skin Tone (Face):** Gently even out blotchy or uneven skin tones on the face. Reduce redness and discoloration for a smoother, more uniform complexion without looking artificial.');
    if (options.removeForeheadWrinkles) addEdit('Remove Forehead Wrinkles:** Subtly soften the appearance of wrinkles and fine lines on the forehead. Do not remove them completely, just reduce their prominence to a natural level.');
    if (options.removeEyeWrinkles) addEdit('Remove Eye Wrinkles:** Subtly soften the appearance of crow\'s feet and fine lines around the eyes. The goal is a refreshed look, not an unnaturally smooth one.');
    if (options.removeEyeBags) addEdit('Remove Eye Bags:** Gently reduce the prominence of under-eye bags and dark circles. Lighten shadows and smooth the transition to the cheek, but maintain a natural contour.');
    if (options.removeNasalWrinkles) addEdit('Remove Nasolabial Folds:** Soften the appearance of the lines that run from the sides of the nose to the corners of the mouth (nasolabial folds). Reduce the depth of the shadow, but do not eliminate the natural crease entirely.');
    if (options.removeNeckWrinkles) addEdit('Remove Neck Wrinkles:** Subtly soften the appearance of horizontal lines and creases on the neck.');
    if (options.smoothDewySkin) addEdit('Create Smooth, Dewy Skin:** Apply a gentle smoothing effect to the skin to reduce harshness while preserving all natural texture (pores must remain visible). Add a subtle, realistic glow or "sheen" to the high points of the face (cheekbones, bridge of the nose) to simulate a healthy, moisturized look. Avoid a plastic or oily appearance.');
    if (options.whitenAndBrightenSkin) addEdit('Whiten and Brighten Skin:** Gently and subtly lighten the overall skin tone by a small amount and increase its brightness for a more radiant appearance. The effect should be natural, as if the subject were in slightly better lighting, not a change in their ethnicity.');
    if (options.removeDoubleChin) addEdit('Reduce Double Chin:** Subtly reduce the appearance of a double chin by digitally contouring the shadows under the jawline. This should create the illusion of a slightly more defined jaw, but you MUST NOT alter the actual shape of the face, jawline, or chin.');

    if (editCount === 0) {
        promptParts.push('No specific edits were selected. Please perform a general, subtle enhancement of the portrait, improving clarity and overall quality without making any drastic changes.');
    }

    promptParts.push(
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- **Natural Look:** All edits must be subtle and preserve the natural skin texture. Avoid a plastic, blurry, or over-processed appearance.',
        '- **No Other Changes:** Do not change the background, clothing, hair, or any other aspect of the image not specified above.',
        '- **Quality:** The output must be a high-resolution, photorealistic image, free of any AI artifacts.',
        '- **Fidelity & Expression:** Re-confirm that your output perfectly follows the Golden Rule before finalizing. The person\'s facial expression MUST remain IDENTICAL to the original photo. Any deviation is a failure.'
    );

    return promptParts.join('\n');
}


export async function gradeImageWithGemini(base64ImageData: string, mimeType: string, options: ColorGradingOptions): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildPortraitRetouchingPrompt(options);

    const imagePart = {
        inlineData: { data: base64ImageData, mimeType: mimeType },
    };
    const textPart = { text: prompt };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildFaceExpressionPrompt(options: FaceExpressionOptions): string {
    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: PRECISION FACIAL FEATURE EDITING ---',
        '**YOUR ROLE:** You are a master digital artist specializing in hyper-realistic facial modifications. Your task is to apply specific, subtle edits to the person in the photograph while strictly obeying the Golden Rule of identity preservation. The final result must look like an authentic photograph of the same person.',
        '\n--- EDITING INSTRUCTIONS ---',
        'Apply ONLY the following changes. If a category is not mentioned, make no changes to it.'
    ];

    let editsRequested = false;
    let taskCounter = 1;

    // Face Rotation
    if (options.faceRotation !== 'Nhìn thẳng') {
        editsRequested = true;
        let instruction = '';
        switch (options.faceRotation) {
            case 'Xoay trái':
                instruction = 'Slightly and subtly turn the person\'s head to their left (from their perspective).';
                break;
            case 'Xoay phải':
                instruction = 'Slightly and subtly turn the person\'s head to their right (from their perspective).';
                break;
            case 'Ngước lên':
                instruction = 'Subtly tilt the person\'s head upwards, as if they are looking slightly up.';
                break;
            case 'Cúi xuống':
                instruction = 'Subtly tilt the person\'s head downwards, as if they are looking slightly down.';
                break;
        }
        promptParts.push(`**${taskCounter++}. Head Pose Adjustment:** ${instruction} This must be a very minor adjustment. The core facial features and structure must remain identical as per the Golden Rule.`);
    }

    // Eye Control
    if (options.eyeControl !== 'Mặc định') {
        editsRequested = true;
        let instruction = '';
        switch (options.eyeControl) {
            case 'Mở mắt':
                instruction = 'The person\'s eyes are currently closed or squinting. Your task is to open them naturally, making it look as if they are awake and looking forward. You must generate realistic eyes that are a perfect match for the person\'s identity.';
                break;
            case 'Nhắm mắt':
                instruction = 'Your task is to close the person\'s eyes naturally, as if they are peacefully resting or blinking. The change should be subtle and realistic.';
                break;
            case 'Nhìn thẳng':
                instruction = 'Adjust the person\'s gaze so they are looking directly forward at the camera. The head position must remain unchanged.';
                break;
            case 'Nhìn trái':
                instruction = 'Adjust the person\'s gaze to look towards their left. The head position must remain unchanged.';
                break;
            case 'Nhìn phải':
                instruction = 'Adjust the person\'s gaze to look towards their right. The head position must remain unchanged.';
                break;
            case 'Nhìn lên':
                instruction = 'Adjust the person\'s gaze to look upwards. The head position must remain unchanged.';
                break;
            case 'Nhìn xuống':
                instruction = 'Adjust the person\'s gaze to look downwards. The head position must remain unchanged.';
                break;
        }
         promptParts.push(`**${taskCounter++}. Eye Adjustment:** ${instruction} This is a highly sensitive task. The shape, color, and size of the eyes must be preserved. Only the eyelids or gaze direction should change.`);
    }

    // Expression
    if (options.expression !== 'Mặc định') {
        editsRequested = true;
        let instruction = '';
        switch (options.expression) {
            case 'Thêm nụ cười':
                instruction = 'Subtly alter the person\'s expression to add a gentle, natural, closed-mouth smile. The corners of the mouth should lift slightly. Do not show teeth unless absolutely necessary for a natural look. The change must be very subtle and believable for this person.';
                break;
            case 'Xóa nụ cười':
                instruction = 'Alter the person\'s expression to remove their smile, resulting in a neutral, relaxed expression. The mouth should be closed and the face relaxed.';
                break;
        }
        promptParts.push(`**${taskCounter++}. Expression Adjustment:** ${instruction} This modification must not change the person\'s identity. The underlying facial structure must be preserved.`);
    }

    if (!editsRequested) {
        promptParts.push('No specific edits were selected. Return the original image without any changes.');
    }

    promptParts.push(
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- **Subtlety is Key:** All edits must be subtle and hyper-realistic.',
        '- **No Other Changes:** Do not change the background, clothing, hair, lighting, or any other aspect of the image not specified above.',
        '- **Quality:** The output must be a high-resolution, photorealistic image, free of any AI artifacts.',
        '- **Fidelity:** Re-confirm that your output perfectly follows the Golden Rule before finalizing. Any deviation is a failure.'
    );

    return promptParts.join('\n');
}

export async function editFaceAndExpression(base64ImageData: string, mimeType: string, options: FaceExpressionOptions): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildFaceExpressionPrompt(options);

    const imagePart = {
        inlineData: { data: base64ImageData, mimeType: mimeType },
    };
    const textPart = { text: prompt };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildBatchColorGradingPrompt(options: BatchColorGradingOptions): string {
    const promptParts = [
        buildGoldenRule(),
        '\n--- TASK: PROFESSIONAL BATCH PORTRAIT ENHANCEMENT ---',
        '**YOUR ROLE:** You are a high-end digital retoucher. Your task is to enhance a portrait based on a batch of settings, while strictly obeying the Golden Rule of identity preservation.',
    ];

    if (options.category && options.category !== 'All') {
        const categoryMap = {
            'Nam': 'an adult male', 'Nữ': 'an adult female', 'Baby': 'a baby or young child', 'Già': 'an elderly person',
        };
        promptParts.push(`**SUBJECT CONTEXT:** The person is likely ${categoryMap[options.category as keyof typeof categoryMap]}. Apply edits in an age and gender-appropriate way.`);
    }

    promptParts.push('\n--- EDITING PIPELINE ---', 'Apply the following adjustments sequentially and subtly. Preserve natural skin texture at all costs.');

    let editCount = 0;
    const addEdit = (title: string, description: string) => {
        editCount++;
        promptParts.push(`**${editCount}. ${title}:** ${description}`);
    };

    // Lighting and Color Correction (High Priority)
    if (options.lightingCorrection !== 'none') {
        let instruction = '';
        switch (options.lightingCorrection) {
            case 'fixOverexposure': instruction = "The image is overexposed (cháy sáng). Your primary task is to recover lost highlight detail and reduce the brightness to a natural, balanced level. Focus on skin tones and bright background areas."; break;
            case 'fixBacklight': instruction = "The image is backlit (ngược sáng), making the subject dark. Your primary task is to significantly brighten the subject to be correctly exposed while slightly toning down the background brightness to create a well-balanced portrait."; break;
            case 'fixUnderexposure': instruction = "The image is underexposed (quá tối). Your primary task is to increase the overall brightness and lift the shadows to reveal details, especially on the subject's face, without introducing excessive digital noise."; break;
        }
        addEdit('Lighting Correction (Sửa Ánh Sáng)', instruction);
    }
    if (options.autoColorCorrect) {
        addEdit('Auto Color Correction (Chỉnh Màu Tự Động)', 'Perform a professional automatic color correction. Neutralize any unnatural color casts (e.g., too red, yellow, or green), improve overall contrast, and enhance color vibrancy for a clean, true-to-life look.');
    }
    
    // Retouching
    if (options.removeBlemishes) addEdit('Remove Blemishes (Face & Body)', 'Carefully remove temporary skin imperfections like pimples, acne, and minor redness from all visible skin. DO NOT remove permanent features like moles or scars.');
    if (options.neutralizeColorCast) addEdit('Neutralize Skin Color Cast (Face)', 'Analyze facial skin tones. If an unnatural color cast exists, neutralize it to achieve a natural, balanced skin tone without changing the person\'s inherent skin color.');
    if (options.evenSkinTone) addEdit('Even Skin Tone (Face)', 'Gently even out blotchy or uneven skin tones on the face for a smoother, more uniform complexion.');
    if (options.removeForeheadWrinkles) addEdit('Soften Forehead Wrinkles', 'Subtly soften the appearance of wrinkles and fine lines on the forehead.');
    if (options.removeEyeWrinkles) addEdit('Soften Eye Wrinkles', 'Subtly soften the appearance of crow\'s feet and fine lines around the eyes.');
    if (options.removeEyeBags) addEdit('Reduce Eye Bags', 'Gently reduce the prominence of under-eye bags and dark circles.');
    if (options.removeNasalWrinkles) addEdit('Soften Nasolabial Folds', 'Soften the lines from the nose to the mouth corners, reducing shadow depth without full removal.');
    if (options.removeNeckWrinkles) addEdit('Soften Neck Wrinkles', 'Subtly soften horizontal lines and creases on the neck.');
    if (options.smoothDewySkin) addEdit('Create Smooth, Dewy Skin', 'Apply a gentle smoothing effect while preserving all natural pore texture. Add a subtle, realistic glow to the high points of the face (cheekbones, nose bridge).');
    if (options.whitenAndBrightenSkin) addEdit('Whiten and Brighten Skin', 'Gently and subtly lighten the overall skin tone and increase its brightness for a radiant look, as if in slightly better lighting.');
    if (options.removeDoubleChin) addEdit('Reduce Double Chin', 'Subtly reduce a double chin by digitally contouring shadows under the jawline. DO NOT alter the actual shape of the jawline or chin.');

    if (editCount === 0) {
        promptParts.push('**General Enhancement:** No specific edits were selected. Please perform a subtle, overall enhancement, improving clarity and balance without making any drastic changes.');
    }

    promptParts.push(
        '\n--- FINAL OUTPUT REQUIREMENTS ---',
        '- **Natural Look:** All edits must be subtle. Avoid a plastic, blurry, or over-processed appearance.',
        '- **No Other Changes:** Do not change the background (unless correcting lighting), clothing, or hair.',
        '- **Quality:** The output must be a high-resolution, photorealistic image, free of any AI artifacts.',
        '- **Fidelity & Expression:** Re-confirm that your output perfectly follows the Golden Rule before finalizing. The person\'s facial expression MUST remain IDENTICAL. Any deviation is a failure.'
    );

    return promptParts.join('\n');
}

export async function gradeAndCorrectImageWithGemini(base64ImageData: string, mimeType: string, options: BatchColorGradingOptions): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildBatchColorGradingPrompt(options);

    const imagePart = {
        inlineData: { data: base64ImageData, mimeType: mimeType },
    };
    const textPart = { text: prompt };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildCleanBackgroundPrompt(options: CleanBackgroundOptions): string {
    const promptParts = [
        `--- TASK: PRECISION OBJECT REMOVAL & INPAINTING ---`,
        `**YOUR ROLE:** You are an expert photo editor specializing in object removal and photorealistic inpainting.`,
        `**PRIMARY GOAL:** Your task is to completely remove a specific object or set of objects from the provided image and then perfectly reconstruct the background that was behind them. The final result must look like the object was never there.`,
        `\n--- OBJECT(S) TO REMOVE ---`
    ];

    switch (options.mode) {
        case 'wires':
            promptParts.push('- **Target:** All electrical wires, power lines, cables, and ropes in the image.');
            break;
        case 'poles':
            promptParts.push('- **Target:** All poles, posts, columns, and similar vertical structures (e.g., utility poles, signposts, streetlights, masts).');
            break;
        case 'wires_and_poles':
            promptParts.push('- **Target:** All electrical wires, power lines, cables, ropes, AND all poles, posts, columns, and similar vertical structures (e.g., utility poles, signposts, streetlights, masts).');
            break;
        case 'people':
            promptParts.push('- **Target:** All people in the image. If there is a clear main subject in a portrait, you may keep them, but remove everyone else in the background. If it is a group photo or landscape, remove all people.');
            break;
        case 'dust':
            promptParts.push('- **Target:** All small dust particles, sensor spots, and minor speckles throughout the image. These are typically small, dark or light spots that are not part of the original scene.');
            break;
        case 'glare':
            promptParts.push('- **Target:** All lens flare, light glare, and bright reflections that obscure details in the image. This includes sun spots and reflections from artificial lights.');
            break;
        case 'watermarks':
            promptParts.push('- **Target:** All watermarks, logos, text overlays, and date stamps on the image. These are typically semi-transparent or opaque text/graphics added on top of the photo.');
            break;
        case 'description':
            promptParts.push(`- **Target:** The user has specified the following to be removed: "${options.description}"`);
            break;
    }
    
    promptParts.push(
        `\n--- STRICT RULES & WORKFLOW ---`,
        `1.  **IDENTIFY & MASK:** Accurately identify and create a precise internal mask for ONLY the target object(s) specified above.`,
        `2.  **REMOVE COMPLETELY:** Erase the masked object(s) entirely. Leave no traces, shadows, or reflections of the removed object(s).`,
        `3.  **INPAINT FLAWLESSLY:** This is the most critical step. Analyze the surrounding pixels, textures, patterns, and lighting. Use this information to generate a new background that seamlessly fills the erased area. The inpainted section must perfectly match the rest of the image in terms of color, lighting, texture, and perspective.`,
        `4.  **PRESERVE EVERYTHING ELSE:** DO NOT alter, edit, or change any other part of the image. The final output must be identical to the original, except for the removal of the specified object(s) and the reconstructed background.`,
        `\n--- FINAL CHECK ---`,
        `The output image should look like a photograph taken without the target object(s) ever being present. There should be no signs of digital manipulation.`
    );
    
    return promptParts.join('\n');
}

export async function cleanBackgroundImage(
    base64ImageData: string,
    mimeType: string,
    options: CleanBackgroundOptions
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildCleanBackgroundPrompt(options);

    const imagePart = {
        inlineData: { data: base64ImageData, mimeType: mimeType },
    };
    const textPart = { text: prompt };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildBackgroundReplacementPrompt(options: BackgroundReplacementOptions, refinementPrompt?: string): string {
    const promptParts = [
        `--- TASK: PHOTOREALISTIC BACKGROUND REPLACEMENT ---`,
        `**YOUR ROLE:** You are a master photo compositor. Your task is to replace the background of an image while making the result look completely real.`,
        `**PRIMARY GOAL:** Identify the main subject(s) in the first image, perfectly segment them from their original background, and place them onto a new background as specified.`,
        `\n--- INPUT IMAGES ---`,
        `- **Image 1 (Required):** The source image containing the subject(s).`,
    ];

    if (options.mode === 'upload') {
        promptParts.push(`- **Image 2 (Required):** The new background image.`);
    }

    promptParts.push(
        `\n--- WORKFLOW & STRICT RULES ---`,
        `1.  **IDENTIFY & SEGMENT:** In Image 1, create a perfect, hair-level-detailed mask of the primary subject(s).`,
        `2.  **PREPARE NEW BACKGROUND:**`
    );

    if (options.mode === 'description') {
        promptParts.push(`    - Generate a new, high-quality, photorealistic background based on this description: "${options.description}".`);
    } else { // mode === 'upload'
        promptParts.push(
            `    - **Analyze Composition:** First, analyze the aspect ratio and subject framing in Image 1 (the source image).`,
            `    - **Crop Background to Fit:** Use Image 2 as the new background. CRITICAL: Do not just place the small subject on the large background. Instead, you MUST intelligently crop the background (Image 2) to create a new composition that matches the framing and aspect ratio of the original subject image (Image 1). The final image must feel naturally framed around the subject.`,
            `    - **Example:** If the subject image is a vertical portrait and the new background image is a wide landscape, you must crop a vertical section from the landscape to use as the new background. Do not shrink the subject.`
        );
    }

    promptParts.push(
        `3.  **COMPOSITE & INTEGRATE (CRITICAL STEP):** This is the most important part. Place the segmented subject onto the newly prepared background. To make it look real, you MUST:`,
        `    - **Match Lighting:** Analyze the light source direction, color temperature (warm/cool), and intensity of the new background. Subtly adjust the lighting on the subject to match it perfectly.`,
        `    - **Cast Realistic Shadows:** The subject must cast a believable shadow onto the new background. The shadow's direction, softness, and length must be determined by the background's light source.`,
        `    - **Color Harmony:** Perform color grading on the subject to ensure its colors harmonize with the new environment. The subject should not "pop out" unnaturally.`,
        `    - **Edge Blending:** Ensure the edges of the subject are perfectly blended with the new background. No halos or sharp cut-out lines.`,
        `4.  **PRESERVE SUBJECT:** DO NOT alter the subject's identity, pose, clothing, expression, or features in any way. Only their lighting and color should be adjusted for the composite.`
    );
    
    if (refinementPrompt) {
        promptParts.push(
            `\n--- REFINEMENT INSTRUCTION ---`,
            `**User's Additional Request:** After the initial composition, apply this final adjustment: "${refinementPrompt}". This might involve changing the background again or modifying the subject's lighting further.`
        );
    }

    promptParts.push(
        `\n--- FINAL CHECK ---`,
        `The output must be a single, cohesive, photorealistic image. It should not look like a cut-and-paste collage.`
    );
    
    return promptParts.join('\n');
}

export async function replaceBackground(
    base64ImageData: string,
    mimeType: string,
    options: BackgroundReplacementOptions,
    refinementPrompt?: string
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildBackgroundReplacementPrompt(options, refinementPrompt);

    const subjectImagePart = {
        inlineData: { data: base64ImageData, mimeType: mimeType },
    };
    
    const textPart = { text: prompt };

    // FIX: The `parts` array was being inferred as containing only image parts,
    // causing a type error when the text part was pushed. This has been refactored
    // to collect image parts first and then create the final `parts` array
    // immutably, allowing TypeScript to correctly infer the union type.
    const imageParts = [subjectImagePart];

    if (options.mode === 'upload' && options.backgroundImage) {
        const backgroundImagePart = {
            inlineData: {
                data: options.backgroundImage.base64,
                mimeType: options.backgroundImage.mimeType,
            },
        };
        imageParts.push(backgroundImagePart);
    }
    
    const parts = [...imageParts, textPart];

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: parts,
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        throw new Error(`The AI failed to generate an image and returned text instead: "${textResponse.substring(0, 200)}..."`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}

function buildProfessionalAIEditingPrompt(options: ProfessionalAIEditingOptions): string {
    const promptParts = [
        buildGoldenRule(), // Always start with the golden rule
        '\n--- TASK: ADVANCED PROFESSIONAL AI PORTRAIT EDITING ---',
        '**YOUR ROLE:** You are a master digital retoucher and photo editor. Your task is to apply a series of high-end, subtle edits to the provided portrait based on the user\'s specifications. The final result must be photorealistic and preserve the subject\'s core identity.',
    ];

    // --- Skin Retouching ---
    if (options.blemishRemoval > 0 || options.wrinkleRemoval > 0 || options.skinTone !== 'none') {
        promptParts.push('\n--- Part 1: Skin Retouching ---');
        if (options.blemishRemoval > 0) {
            promptParts.push(`- **Blemish Removal:** At an intensity of ${options.blemishRemoval}%, carefully remove temporary skin imperfections such as pimples, acne, and minor redness. Do not remove permanent features like moles or scars. Preserve natural skin texture.`);
        }
        if (options.wrinkleRemoval > 0) {
            promptParts.push(`- **Wrinkle Smoothing:** At an intensity of ${options.wrinkleRemoval}%, subtly soften the appearance of fine lines and wrinkles. Do not eliminate them completely. The goal is a refreshed, natural look.`);
        }
        if (options.skinTone === 'evenOut') {
            promptParts.push('- **Skin Tone Correction:** Gently even out blotchy or uneven skin tones for a smoother, more uniform complexion without looking artificial.');
        }
        if (options.skinTone === 'reduceShine') {
            promptParts.push('- **Reduce Shine:** Subtly reduce glossy or oily shine on the skin, creating a more matte but still natural finish.');
        }
    }

    // --- Face Contouring ---
    if (options.faceWidth !== 0 || options.jawline !== 0 || options.sharpenEyes || options.removeGlassGlare || options.whitenTeeth || options.addSmile) {
        promptParts.push('\n--- Part 2: Face & Feature Enhancement ---');
        if (options.faceWidth !== 0) {
            const direction = options.faceWidth > 0 ? 'widen' : 'slim';
            promptParts.push(`- **Face Shape:** Subtly ${direction} the overall face shape by a very small amount (${Math.abs(options.faceWidth)}% intensity). This must be an extremely subtle change.`);
        }
        if (options.jawline !== 0) {
            const direction = options.jawline > 0 ? 'strengthen' : 'soften';
            promptParts.push(`- **Jawline:** Subtly ${direction} the jawline for a more defined or gentle look (${Math.abs(options.jawline)}% intensity). Do not alter the core facial structure.`);
        }
        if (options.sharpenEyes) {
            promptParts.push('- **Eye Enhancement:** Increase the clarity and sharpness of the eyes. Add a subtle, natural catchlight to make them pop.');
        }
        if (options.removeGlassGlare) {
            promptParts.push('- **Remove Glasses Glare:** If the subject is wearing glasses, remove any bright glares or reflections from the lenses, making the eyes behind them fully visible.');
        }
        if (options.whitenTeeth) {
            promptParts.push('- **Teeth Whitening:** Naturally whiten the teeth. Avoid an overly bright, artificial look.');
        }
        if (options.addSmile) {
             promptParts.push('- **Add Smile:** Subtly alter the expression to add a gentle, natural, closed-mouth smile.');
        }
    }

    // --- Hair & Makeup ---
    if (options.makeupStyle !== 'none' || options.hairColor) {
        promptParts.push('\n--- Part 3: Hair & Makeup ---');
        if (options.makeupStyle === 'natural') {
            promptParts.push('- **Makeup:** Apply subtle, natural-looking makeup. This includes light foundation to even skin tone, a touch of mascara, and a neutral lip color.');
        }
        if (options.makeupStyle === 'glamorous') {
            promptParts.push('- **Makeup:** Apply a more glamorous makeup look. This includes foundation, contouring, defined eyeliner, eyeshadow, and a bold lip color.');
        }
        if (options.hairColor) {
            promptParts.push(`- **Hair Color:** Change the subject's hair color to ${options.hairColor}. The change must look natural, with realistic highlights and shadows, and perfectly follow the original hairline.`);
        }
    }
    
    // --- Body Tuning ---
    if (options.waistSlimness > 0 || options.hipWidth > 0 || options.armSlimness > 0 || options.legSlimness > 0) {
        promptParts.push('\n--- Part 4: Body Contouring ---');
        promptParts.push('Apply the following body adjustments using a subtle "liquify" effect. The result must be realistic and proportional.');
        if (options.waistSlimness > 0) {
            promptParts.push(`- **Waist:** Slightly slim the waist by approximately ${options.waistSlimness}%.`);
        }
        if (options.hipWidth > 0) {
            promptParts.push(`- **Hips:** Slightly widen the hips by approximately ${options.hipWidth}%.`);
        }
        if (options.armSlimness > 0) {
            promptParts.push(`- **Arms:** Subtly slim the arms by approximately ${options.armSlimness}%.`);
        }
        if (options.legSlimness > 0) {
            promptParts.push(`- **Legs:** Subtly slim the legs by approximately ${options.legSlimness}%.`);
        }
    }

    // --- Background Removal ---
    if (options.backgroundAction !== 'none') {
        promptParts.push('\n--- Part 5: Background Editing ---');
        promptParts.push('- **Action:** Perfectly segment the subject from the background.');
        switch (options.backgroundAction) {
            case 'transparent':
                promptParts.push('- **New Background:** Make the background transparent. The final output must be a PNG with a proper alpha channel.');
                break;
            case 'white':
                promptParts.push('- **New Background:** Replace the background with a solid, clean, professional white color.');
                break;
            case 'description':
                 promptParts.push(`- **New Background:** Generate a new, photorealistic background based on this description: "${options.backgroundDescription}".`);
                 break;
        }
        if (options.addShadow) {
            promptParts.push('- **Shadows:** After placing the subject on the new background, cast a soft, realistic drop shadow behind and beneath them to ground them in the scene.');
        }
    }

    promptParts.push(
        '\n--- FINAL CHECK ---',
        'Ensure all edits are seamlessly blended. The final image must be a single, cohesive, high-resolution photograph. The subject\'s identity must be perfectly preserved as per the Golden Rule.'
    );

    return promptParts.join('\n');
}

export async function professionalAIEdit(
    base64ImageData: string,
    mimeType: string,
    options: ProfessionalAIEditingOptions
): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = buildProfessionalAIEditingPrompt(options);

    const imagePart = {
        inlineData: { data: base64ImageData, mimeType: mimeType },
    };
    const textPart = { text: prompt };

    const response = await ai.models.generateContent({
        model: EDIT_MODEL_NAME,
        contents: {
            parts: [imagePart, textPart],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const responseCandidate = response.candidates?.[0];

    if (!responseCandidate || !responseCandidate.content?.parts || responseCandidate.content.parts.length === 0) {
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Request was blocked. Reason: ${response.promptFeedback.blockReason}`);
        }
        if (response.text) {
             throw new Error(`The AI returned an error message: ${response.text}`);
        }
        throw new Error(`The API returned an empty or invalid response.`);
    }

    for (const part of responseCandidate.content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
            const base64ImageBytes = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }

    const textResponse = response.text;
    if (textResponse) {
        const truncatedText = textResponse.length > 200 ? `${textResponse.substring(0, 200)}...` : textResponse;
        throw new Error(`The AI failed to generate an image and returned text instead: "${truncatedText}"`);
    }

    throw new Error("No processed image found in the Gemini API response.");
}