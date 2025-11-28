import React, { useState, useRef } from 'react';
import { useToast } from './Toast';
import { LoadingSpinner } from './LoadingSpinner';
import { Icon } from './Icon';
import * as geminiService from '../services/geminiService';

interface LogoGeneratorProps {
    onSetLogo: (url: string) => void;
    onClose: () => void;
}

export const LogoGenerator: React.FC<LogoGeneratorProps> = ({ onSetLogo, onClose }) => {
    const { addToast } = useToast();
    const [activeTab, setActiveTab] = useState<'generate' | 'upload'>('generate');

    // --- Generate Tab State ---
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
    const [prompt, setPrompt] = useState<string>(`Un logotipo minimalista y futurista para una tienda de comercio electrónico llamada 'Evolución Tecnológica IA'. El diseño debe incorporar elementos abstractos que representen una red neuronal o un circuito cerebral, combinados con una fuente elegante y moderna. La paleta de colores debe estar dominada por azul eléctrico, plata y gris oscuro, transmitiendo una sensación de innovación, inteligencia y alta tecnología. El logotipo debe ser limpio, profesional y fácilmente reconocible sobre un fondo oscuro.`);

    // --- Upload Tab State ---
    const [uploadedFile, setUploadedFile] = useState<{ url: string; } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // --- Handlers ---
    const handleGenerate = async () => {
        setIsGenerating(true);
        setGeneratedImageUrl(null);
        try {
            const imageUrl = await geminiService.generateConceptImage(prompt);
            setGeneratedImageUrl(imageUrl);
        } catch (error) {
            console.error("Error al generar el logo:", error);
            addToast('Hubo un error al generar el logo.', 'error');
        } finally {
            setIsGenerating(false);
        }
    };
    
    const handleSetGeneratedLogo = () => {
        if (generatedImageUrl) {
            onSetLogo(generatedImageUrl);
            addToast('¡Logo de la aplicación actualizado!', 'success');
        }
    };
    
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && file.type.startsWith('image/')) {
            if (uploadedFile) {
                URL.revokeObjectURL(uploadedFile.url);
            }
            setUploadedFile({ url: URL.createObjectURL(file) });
        } else if (file) {
            addToast('Por favor, selecciona un archivo de imagen válido.', 'error');
        }
    };

    const handleSetUploadedLogo = () => {
        if (uploadedFile) {
            onSetLogo(uploadedFile.url);
            addToast('¡Logo de la aplicación actualizado!', 'success');
        }
    };
    
    const renderGenerateTab = () => (
        <div>
            <p className="mb-4 text-sm">Usa Imagen para generar un logo para tu tienda. Puedes ajustar el prompt para obtener diferentes resultados.</p>
            <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                className="w-full bg-background border border-on-surface-variant/20 rounded-md p-2 mb-4 text-sm"
                rows={5}
                disabled={isGenerating}
            />
            {isGenerating ? (
                <LoadingSpinner message="Generando logo..." />
            ) : generatedImageUrl ? (
                <div className="flex flex-col items-center gap-4">
                    <img src={generatedImageUrl} alt="Logo generado" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                    <div className="w-full flex gap-4">
                        <button onClick={handleSetGeneratedLogo} className="flex-1 bg-primary text-white py-2 rounded-md hover:bg-primary-dark transition">
                            Establecer como Logo
                        </button>
                        <button onClick={() => setGeneratedImageUrl(null)} className="flex-1 bg-secondary text-white py-2 rounded-md hover:bg-opacity-80 transition">
                            Descartar
                        </button>
                    </div>
                </div>
            ) : (
                <button onClick={handleGenerate} className="w-full bg-primary text-white py-2 rounded-md hover:bg-primary-dark transition">
                    Generar Logo
                </button>
            )}
        </div>
    );
    
    const renderUploadTab = () => (
      <div>
        <p className="mb-4 text-sm">Sube tu propio archivo de imagen como logo.</p>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <button 
            onClick={() => fileInputRef.current?.click()} 
            className="w-full flex items-center justify-center gap-2 bg-secondary text-white py-2 rounded-md hover:bg-opacity-80 transition"
        >
           <Icon name="upload" className="w-5 h-5"/> {uploadedFile ? 'Cambiar Imagen' : 'Seleccionar Imagen'}
        </button>
        {uploadedFile && (
           <div className="flex flex-col items-center gap-4 mt-4">
               <img src={uploadedFile.url} alt="Vista previa" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
               <div className="w-full flex gap-4">
                   <button onClick={handleSetUploadedLogo} className="flex-1 bg-primary text-white py-2 rounded-md hover:bg-primary-dark transition">
                       Establecer como Logo
                   </button>
               </div>
           </div>
        )}
      </div>
    );

    return (
        <div>
            <div className="flex border-b border-on-surface-variant/20 mb-4">
                <button 
                    onClick={() => setActiveTab('generate')} 
                    className={`px-4 py-2 font-semibold transition-colors ${activeTab === 'generate' ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant hover:text-white'}`}
                >
                    Generar con IA
                </button>
                <button 
                    onClick={() => setActiveTab('upload')} 
                    className={`px-4 py-2 font-semibold transition-colors ${activeTab === 'upload' ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant hover:text-white'}`}
                >
                    Subir Imagen
                </button>
            </div>
            {activeTab === 'generate' ? renderGenerateTab() : renderUploadTab()}
        </div>
    );
};
