
import { GoogleGenAI, Chat, GenerateContentResponse, Type, Modality, FunctionDeclaration } from "@google/genai";
import { Product, Sale } from "../types";

let ai: GoogleGenAI;

// Helper para obtener la API KEY de forma compatible (Vite usa import.meta.env, Node usa process.env)
const getApiKey = () => {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
        // @ts-ignore
        return import.meta.env.VITE_API_KEY;
    }
    return process.env.API_KEY;
};

const getAi = () => {
    if (!ai) {
        const apiKey = getApiKey();
        if (!apiKey) {
            throw new Error("API_KEY no está configurada. Asegúrate de tener un archivo .env con VITE_API_KEY (Vite) o API_KEY (Node).");
        }
        ai = new GoogleGenAI({ apiKey: apiKey });
    }
    return ai;
};

// --- CHATBOT ---
export const createChat = (): Chat => {
    const ai = getAi();
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'Eres un asistente experto de la tienda de comercio electrónico "Evolución Tecnológica IA". Eres amigable, servicial y conoces todos los productos. Responde en español.',
        },
    });
};

export const summarizeConversation = async (conversationHistory: string): Promise<string> => {
    const ai = getAi();
    const prompt = `Por favor, resume la siguiente conversación de manera concisa en español:\n\n${conversationHistory}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
};

// --- THINKING MODE ---
export const generateMarketingDescription = async (productName: string, specs: Record<string, string>): Promise<string> => {
    const ai = getAi();
    const prompt = `
        Actúa como un experto en marketing de tecnología de clase mundial.
        Crea una descripción de marketing detallada y persuasiva para el siguiente producto, enfocándote en los beneficios para un gamer de alto rendimiento o un profesional creativo exigente.
        
        Producto: ${productName}
        Especificaciones: ${JSON.stringify(specs, null, 2)}

        La descripción debe estar en español, tener un tono emocionante y profesional, y seguir estrictamente esta estructura:
        1.  **Título Atractivo**: Un titular corto y potente que capte la atención.
        2.  **Párrafo Introductorio**: Un párrafo que presente el producto y su promesa principal.
        3.  **Lista de Beneficios Clave**: Una lista con viñetas (usando '*' o '-') de 3 a 5 puntos, explicando cómo cada característica se traduce en un beneficio real para el usuario.
        4.  **Párrafo de Cierre**: Un párrafo final que resuma el valor y llame a la acción, instando al cliente a comprar.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            thinkingConfig: { thinkingBudget: 32768 },
            temperature: 0.8,
        },
    });
    return response.text;
};

// --- LOW-LATENCY ---
export const generateSlogan = async (productName: string): Promise<string> => {
    const ai = getAi();
    const prompt = `Genera 3 eslóganes cortos y pegadizos en español para el producto: ${productName}. Devuelve solo los eslóganes, cada uno en una nueva línea.`;
    const response = await ai.models.generateContent({
        model: 'gemini-flash-lite-latest',
        contents: prompt,
    });
    return response.text;
};

// --- IMAGE GENERATION ---
export const generateConceptImage = async (prompt: string): Promise<string> => {
    const ai = getAi();
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '1:1',
        },
    });
    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64ImageBytes}`;
};

// --- IMAGE EDITING ---
export const editImage = async (base64ImageData: string, mimeType: string, prompt: string): Promise<string> => {
    const ai = getAi();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: base64ImageData,
                        mimeType: mimeType,
                    },
                },
                {
                    text: prompt,
                },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });

    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            const base64ImageBytes: string = part.inlineData.data;
            return `data:image/png;base64,${base64ImageBytes}`;
        }
    }
    throw new Error("No se pudo editar la imagen.");
};

// --- VIDEO GENERATION ---
export const generateVideoFromImage = async (base64ImageData: string, mimeType: string, prompt: string, aspectRatio: '16:9' | '9:16') => {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("API Key missing");
    
    const ai = new GoogleGenAI({ apiKey: apiKey }); // Re-create to get latest key
    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        image: {
            imageBytes: base64ImageData,
            mimeType: mimeType,
        },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: aspectRatio
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("No se pudo generar el video.");

    const videoResponse = await fetch(`${downloadLink}&key=${apiKey}`);
    const videoBlob = await videoResponse.blob();
    return URL.createObjectURL(videoBlob);
};

// --- SEARCH GROUNDING ---
export const searchWeb = async (query: string): Promise<GenerateContentResponse> => {
    const ai = getAi();
    return ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });
};

// --- MAPS GROUNDING ---
export const findNearbyStores = async (latitude: number, longitude: number): Promise<GenerateContentResponse> => {
    const ai = getAi();
    return ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: "Encuentra tiendas de electrónica o componentes de PC cerca de mí.",
        config: {
            tools: [{ googleMaps: {} }],
            toolConfig: {
                retrievalConfig: {
                    latLng: {
                        latitude: latitude,
                        longitude: longitude,
                    },
                },
            },
        },
    });
};

// --- LIVE API ---
export const connectLive = async (callbacks: any) => {
    const ai = getAi();
    const controlLightFunctionDeclaration: FunctionDeclaration = {
        name: 'toggleStoreLights',
        parameters: {
            type: Type.OBJECT,
            description: 'Enciende o apaga las luces de la tienda virtual.',
            properties: {
                status: {
                    type: Type.STRING,
                    description: 'El estado deseado de las luces: "encendido" o "apagado".',
                },
            },
            required: ['status'],
        },
    };

    return ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: callbacks,
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
            },
            systemInstruction: 'Eres un amigable asistente de voz para la tienda Evolución Tecnológica. Ayuda a los usuarios a navegar por la tienda y responde sus preguntas sobre productos. Habla en español.',
            tools: [{functionDeclarations: [controlLightFunctionDeclaration]}],
        },
    });
};

// --- ADMIN: AI CATALOG IMPORTER (TEXT) ---
export const parseProductListWithAI = async (text: string, existingProducts: Product[]): Promise<Product[]> => {
    const ai = getAi();
    const prompt = `
        Basado en el catálogo de productos existente, interpreta el siguiente texto y devuelve un array JSON de los productos mencionados.
        El texto puede contener cantidades y nombres de productos. Debes encontrar la coincidencia más cercana en el catálogo.
        No inventes productos. Si un producto no puede ser encontrado, omítelo.
        
        Catálogo Existente: ${JSON.stringify(existingProducts.map(p => ({id: p.id, name: p.name, category: p.category})))}

        Texto a interpretar: "${text}"

        La salida debe ser únicamente un array JSON válido de objetos de producto completos.
        Para 'specs', devuelve un array de objetos con 'key' y 'value'.
    `;
    
    // Schema must not have empty objects. We change specs to an array of KV pairs.
    const productSchema = {
        type: Type.OBJECT,
        properties: {
            id: { type: Type.NUMBER },
            name: { type: Type.STRING },
            category: { type: Type.STRING },
            price: { type: Type.NUMBER },
            wholesalePrice: { 
                type: Type.OBJECT,
                properties: {
                    quantity: { type: Type.NUMBER },
                    percentageDiscount: { type: Type.NUMBER },
                },
                nullable: true
            },
            imageUrl: { type: Type.STRING },
            description: { type: Type.STRING },
            specs: { 
                type: Type.ARRAY, 
                items: {
                    type: Type.OBJECT,
                    properties: {
                        key: { type: Type.STRING },
                        value: { type: Type.STRING }
                    }
                }
            }
        }
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: productSchema
            }
        }
    });

    try {
        const jsonString = response.text.trim();
        const rawProducts = JSON.parse(jsonString);
        // Map back the specs array to Record<string, string>
        return rawProducts.map((p: any) => ({
            ...p,
            specs: Array.isArray(p.specs) 
                ? p.specs.reduce((acc: any, curr: any) => {
                    if (curr.key && curr.value) acc[curr.key] = curr.value;
                    return acc;
                  }, {}) 
                : {}
        }));
    } catch (e) {
        console.error("Error al parsear la respuesta de la IA:", e);
        throw new Error("La IA devolvió un formato de producto no válido.");
    }
};

// --- ADMIN: AI CATALOG IMPORTER (FILE - PDF/CSV/IMAGE) ---
export const parseCatalogFileWithAI = async (data: string, mimeType: string): Promise<Product[]> => {
    const ai = getAi();
    let prompt = `
        Analiza la información del catálogo adjunto.
        Extrae la información de todos los productos listados y devuélvela como un array JSON estructurado.
        
        Para cada producto, intenta inferir o extraer:
        - id (si no existe, genera uno numérico aleatorio)
        - name (Nombre del producto)
        - category (Categoría)
        - price (Precio numérico)
        - description (Descripción breve)
        - specs (Lista de especificaciones técnicas encontradas, formato clave-valor)
        
        Usa una imagen placeholder por defecto (ej: https://picsum.photos/400) si no hay URL de imagen.
    `;

    const parts = [];
    
    if (mimeType === 'text/csv' || mimeType === 'text/plain' || mimeType === 'application/json') {
        parts.push({ text: `Aquí tienes los datos del archivo (${mimeType}):\n\n${data}` });
    } else {
        parts.push({ 
            inlineData: {
                data: data,
                mimeType: mimeType
            }
        });
    }
    
    parts.push({ text: prompt });

    // Schema must not have empty objects. We change specs to an array of KV pairs.
    const productSchema = {
        type: Type.OBJECT,
        properties: {
            id: { type: Type.NUMBER },
            name: { type: Type.STRING },
            category: { type: Type.STRING },
            price: { type: Type.NUMBER },
            wholesalePrice: { 
                type: Type.OBJECT,
                properties: {
                    quantity: { type: Type.NUMBER },
                    percentageDiscount: { type: Type.NUMBER },
                },
                nullable: true
            },
            imageUrl: { type: Type.STRING },
            description: { type: Type.STRING },
            specs: { 
                type: Type.ARRAY, 
                items: {
                    type: Type.OBJECT,
                    properties: {
                        key: { type: Type.STRING },
                        value: { type: Type.STRING }
                    }
                }
            }
        }
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: parts },
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: productSchema
            }
        }
    });

    try {
        const jsonString = response.text.trim();
        const rawProducts = JSON.parse(jsonString);
        // Map back the specs array to Record<string, string>
        return rawProducts.map((p: any) => ({
            ...p,
            specs: Array.isArray(p.specs) 
                ? p.specs.reduce((acc: any, curr: any) => {
                    if (curr.key && curr.value) acc[curr.key] = curr.value;
                    return acc;
                  }, {}) 
                : {}
        }));
    } catch (e) {
        console.error("Error al parsear el archivo con IA:", e);
        throw new Error("No se pudo extraer información válida del archivo.");
    }
};


// --- ADMIN: AI SALES ANALYSIS ---
export const analyzeSalesData = async (sales: Sale[]): Promise<string> => {
    const ai = getAi();
    if (sales.length === 0) {
        return "No hay datos de ventas para analizar.";
    }
    const prompt = `
        Eres un experto analista de negocios para una tienda de componentes de PC llamada "Evolución Tecnológica IA".
        Analiza los siguientes datos de ventas y proporciona un informe conciso en español, usando formato markdown.

        Datos de Ventas:
        ${JSON.stringify(sales, null, 2)}

        El informe debe incluir:
        1.  **Resumen General**: Total de ventas, número de transacciones.
        2.  **Productos Más Vendidos**: Una lista de los 3 productos con más unidades vendidas.
        3.  **Análisis de Tendencias**: Cualquier patrón interesante que observes (si los datos lo permiten).
        4.  **Recomendaciones Clave**: Ofrece 2-3 sugerencias accionables basadas en los datos para mejorar las ventas, gestionar el inventario o estrategias de marketing.
    `;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
            temperature: 0.5,
        }
    });
    return response.text;
};
