import React, { useState, useRef, useCallback } from 'react';
import { Product } from '../types';
import { LoadingSpinner } from './LoadingSpinner';
import * as geminiService from '../services/geminiService';
import { Icon } from './Icon';
import { useToast } from './Toast';

interface AiToolsProps {
  product: Product;
  isAdmin: boolean;
}

// --- Helper Functions ---
const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            const base64 = result.split(',')[1];
            resolve({ base64, mimeType: file.type });
        };
        reader.onerror = error => reject(error);
    });
};

export const AiTools: React.FC<AiToolsProps> = ({ product, isAdmin }) => {
    const { addToast } = useToast();
    const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});
    const [results, setResults] = useState<Record<string, any>>({});
    const [prompts, setPrompts] = useState<Record<string, string>>({
        slogan: '',
        imageGen: `Una foto de producto cinematográfica de ${product.name} en un escritorio de alta tecnología con iluminación de neón.`,
        imageEdit: 'Añadir un filtro retro y cinematográfico.',
        videoGen: `Una animación de unboxing épica y dinámica del producto ${product.name}.`
    });
    const [uploadedImage, setUploadedImage] = useState<{ file: File; url: string; base64: string; mimeType: string } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const setLoading = (key: string, value: boolean) => setIsLoading(prev => ({ ...prev, [key]: value }));
    const setResult = (key: string, value: any) => setResults(prev => ({ ...prev, [key]: value }));
    const setPrompt = (key: string, value: string) => setPrompts(prev => ({ ...prev, [key]: value }));

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setResult('videoGen', null); // Limpiar video anterior al subir nueva imagen
            const { base64, mimeType } = await fileToBase64(file);
            setUploadedImage({ file, url: URL.createObjectURL(file), base64, mimeType });
        }
    };
    
    // --- API Handlers ---
    const handleGenerateSlogan = useCallback(async () => {
        setLoading('slogan', true);
        try {
            const slogans = await geminiService.generateSlogan(product.name);
            setResult('slogan', slogans.split('\n').filter(s => s));
        } catch (e) { addToast('Error al generar eslóganes.', 'error'); } finally { setLoading('slogan', false); }
    }, [product.name, addToast]);

    const handleGenerateDescription = useCallback(async () => {
        setLoading('description', true);
        try {
            const desc = await geminiService.generateMarketingDescription(product.name, product.specs);
            setResult('description', desc);
        } catch (e) { addToast('Error al generar la descripción.', 'error'); } finally { setLoading('description', false); }
    }, [product.name, product.specs, addToast]);
    
    const handleGenerateImage = useCallback(async () => {
        setLoading('imageGen', true);
        try {
            const imageUrl = await geminiService.generateConceptImage(prompts.imageGen);
            setResult('imageGen', imageUrl);
        } catch(e) { addToast('Error al generar la imagen.', 'error'); } finally { setLoading('imageGen', false); }
    }, [prompts.imageGen, addToast]);
    
    const handleEditImage = useCallback(async () => {
        if (!uploadedImage) {
            addToast("Por favor, sube una imagen primero.", 'info');
            return;
        }
        setLoading('imageEdit', true);
        try {
            const editedImageUrl = await geminiService.editImage(uploadedImage.base64, uploadedImage.mimeType, prompts.imageEdit);
            setResult('imageEdit', editedImageUrl);
        } catch(e) { addToast('Error al editar la imagen.', 'error'); } finally { setLoading('imageEdit', false); }
    }, [uploadedImage, prompts.imageEdit, addToast]);

    const handleGenerateVideo = useCallback(async () => {
        if (!uploadedImage) {
            addToast("Por favor, sube una imagen de inicio para el video.", 'info');
            return;
        }

        setLoading('videoGen', true);
        try {
            if (window.aistudio && !await window.aistudio.hasSelectedApiKey()) {
                await window.aistudio.openSelectKey();
            }
            const videoUrl = await geminiService.generateVideoFromImage(uploadedImage.base64, uploadedImage.mimeType, prompts.videoGen, '16:9');
            setResult('videoGen', videoUrl);
        } catch(e: any) {
            if (e.message.includes("Requested entity was not found")) {
                addToast("La clave API no es válida. Por favor, selecciónela de nuevo.", 'error');
                if (window.aistudio) await window.aistudio.openSelectKey();
            } else {
                 addToast('Error al generar el video. Esto puede tardar varios minutos.', 'error');
            }
        } finally { setLoading('videoGen', false); }
    }, [uploadedImage, prompts.videoGen, addToast]);


    const renderTool = (
        key: string,
        title: string,
        icon: string,
        description: string,
        action: () => void,
        promptKey: string,
        resultDisplay: React.ReactNode
    ) => (
        <div className="bg-background p-6 rounded-lg">
            <h3 className="text-xl font-semibold mb-2 flex items-center"><Icon name={icon} className="mr-2"/> {title}</h3>
            <p className="text-on-surface-variant mb-4 text-sm">{description}</p>
            <textarea
                value={prompts[promptKey]}
                onChange={e => setPrompt(promptKey, e.target.value)}
                className="w-full bg-surface border border-on-surface-variant/20 rounded-md p-2 mb-4 text-sm"
                rows={2}
            />
            <button onClick={action} disabled={isLoading[key]} className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-dark transition w-full disabled:bg-gray-500">
                {isLoading[key] ? 'Generando...' : 'Generar'}
            </button>
            <div className="mt-4 min-h-[50px]">
                {isLoading[key] && <LoadingSpinner message="La IA está trabajando..." />}
                {results[key] && resultDisplay}
            </div>
        </div>
    );

    return (
        <div className="mt-12 border-t-2 border-primary/20 pt-8">
            <h2 className="text-3xl font-bold mb-6 text-center flex items-center justify-center"><Icon name="ai" className="mr-3 w-8 h-8"/>Herramientas de IA de Gemini</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Slogan */}
                <div className="bg-background p-6 rounded-lg">
                    <h3 className="text-xl font-semibold mb-2 flex items-center"><Icon name="ai" className="mr-2"/> Generador de Eslóganes</h3>
                    <p className="text-on-surface-variant mb-4 text-sm">Crea eslóganes rápidos y llamativos para el producto (usa Gemini Flash-Lite).</p>
                    <button onClick={handleGenerateSlogan} disabled={isLoading.slogan} className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-dark transition w-full disabled:bg-gray-500">
                        {isLoading.slogan ? 'Generando...' : 'Generar'}
                    </button>
                    <div className="mt-4 min-h-[50px]">
                        {isLoading.slogan && <LoadingSpinner message="Pensando rápido..." />}
                        {results.slogan && <ul className="list-disc list-inside text-on-surface">{results.slogan.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>}
                    </div>
                </div>
                 {/* Description */}
                 <div className="bg-background p-6 rounded-lg">
                    <h3 className="text-xl font-semibold mb-2 flex items-center"><Icon name="ai" className="mr-2"/> Descripción de Marketing</h3>
                    <p className="text-on-surface-variant mb-4 text-sm">Genera una descripción de producto detallada y persuasiva con el modo de pensamiento de Gemini Pro.</p>
                    <button onClick={handleGenerateDescription} disabled={isLoading.description} className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-dark transition w-full disabled:bg-gray-500">
                        {isLoading.description ? 'Generando...' : 'Generar'}
                    </button>
                    <div className="mt-4 min-h-[50px]">
                        {isLoading.description && <LoadingSpinner message="Pensando profundamente..." />}
                        {results.description && <p className="text-on-surface text-sm whitespace-pre-wrap">{results.description}</p>}
                    </div>
                </div>
                
                {isAdmin ? (
                 <>
                    {/* Image Generation */}
                    {renderTool('imageGen', 'Generador de Imágenes', 'image', 'Crea una imagen conceptual del producto con Imagen 4.', handleGenerateImage, 'imageGen',
                        results.imageGen && (
                            <div className="flex flex-col gap-2">
                                <p className="text-sm text-on-surface-variant text-center font-semibold">Previsualización:</p>
                                <img src={results.imageGen} alt="Generated" className="w-full rounded-lg shadow-md" />
                                <div className="flex gap-2 mt-2">
                                    <button
                                        onClick={() => {
                                            addToast('¡Imagen aplicada con éxito!', 'success');
                                            setResult('imageGen', null);
                                        }}
                                        className="flex-1 bg-primary text-white py-2 rounded-md hover:bg-primary-dark transition text-sm flex items-center justify-center gap-2"
                                    >
                                        <Icon name="check" className="w-4 h-4" />
                                        Aplicar
                                    </button>
                                    <button
                                        onClick={() => setResult('imageGen', null)}
                                        className="flex-1 bg-secondary text-white py-2 rounded-md hover:bg-opacity-80 transition text-sm flex items-center justify-center gap-2"
                                    >
                                        <Icon name="close" className="w-4 h-4" />
                                        Descartar
                                    </button>
                                </div>
                            </div>
                        )
                    )}

                     {/* Image/Video common upload */}
                    <div className="bg-background p-6 rounded-lg md:col-span-2 lg:col-span-3">
                        <h3 className="text-xl font-semibold mb-2">Edición de Imagen y Generación de Video (Admin)</h3>
                        <p className="text-on-surface-variant mb-4 text-sm">Sube una imagen para editarla o para usarla como punto de partida para un video.</p>
                        <input type="file" accept="image/*" onChange={handleFileChange} ref={fileInputRef} className="hidden" />
                        <button onClick={() => fileInputRef.current?.click()} className="flex items-center justify-center w-full p-4 border-2 border-dashed border-on-surface-variant/30 rounded-lg hover:bg-surface">
                           <Icon name="upload" className="mr-2"/> {uploadedImage ? `Cargado: ${uploadedImage.file.name}` : 'Seleccionar Imagen'}
                        </button>
                        {uploadedImage && <img src={uploadedImage.url} alt="Uploaded" className="mt-4 max-h-48 mx-auto rounded-lg" />}
                    </div>

                    {/* Image Editing */}
                    {renderTool('imageEdit', 'Editor de Imágenes (Admin)', 'ai', 'Edita la imagen que subiste usando un prompt de texto (Gemini Flash Image).', handleEditImage, 'imageEdit',
                        results.imageEdit && <img src={results.imageEdit} alt="Edited" className="w-full rounded-lg" />
                    )}

                    {/* Video Generation */}
                    {renderTool('videoGen', 'Generador de Video (Admin)', 'video', 'Crea un video a partir de tu imagen y un prompt con Veo. Puede tardar varios minutos. Se te pedirá que selecciones una clave de API si no lo has hecho. Consulta la documentación de facturación en ai.google.dev/gemini-api/docs/billing.', handleGenerateVideo, 'videoGen',
                        results.videoGen && <video src={results.videoGen} controls autoPlay loop className="w-full rounded-lg" />
                    )}
                 </>
                ) : (
                    <div className="bg-background p-6 rounded-lg">
                        <h3 className="text-xl font-semibold mb-2 flex items-center"><Icon name="ai" className="mr-2"/> Herramientas de Admin</h3>
                        <p className="text-on-surface-variant mb-4 text-sm">Activa el modo administrador en la cabecera para acceder a las herramientas de creación de contenido de IA.</p>
                    </div>
                )}

            </div>
        </div>
    );
};