
import React, { useState, useMemo, useRef, useCallback } from 'react';
import { Product, Sale, SaleItem } from '../types';
import { Icon } from './Icon';
import * as geminiService from '../services/geminiService';
import { LoadingSpinner } from './LoadingSpinner';
import { useToast } from './Toast';

type AdminTab = 'pos' | 'sales' | 'catalog' | 'pricing';

interface AdminDashboardProps {
    products: Product[];
    setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
    sales: Sale[];
    addSale: (sale: Sale) => void;
}

// --- Helper functions locally ---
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

const fileToText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsText(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

// --- Sub-components for each tab ---

const PosTab: React.FC<{ products: Product[]; addSale: (sale: Sale) => void }> = ({ products, addSale }) => {
    const [cart, setCart] = useState<SaleItem[]>([]);
    const [showTicket, setShowTicket] = useState<Sale | null>(null);

    const addToCart = (product: Product) => {
        setCart(prev => {
            const existing = prev.find(item => item.productId === product.id);
            if (existing) {
                return prev.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prev, { productId: product.id, name: product.name, quantity: 1, price: product.price }];
        });
    };

    const updateQuantity = (productId: number, newQuantity: number) => {
        if (newQuantity <= 0) {
            setCart(prev => prev.filter(item => item.productId !== productId));
        } else {
            setCart(prev => prev.map(item => item.productId === productId ? { ...item, quantity: newQuantity } : item));
        }
    };

    const total = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

    const handleRegisterSale = () => {
        if (cart.length === 0) return;
        const newSale: Sale = {
            id: `VEN-${Date.now()}`,
            date: new Date().toISOString(),
            items: cart,
            total: total
        };
        addSale(newSale);
        setShowTicket(newSale);
        setCart([]);
    };

    return (
        <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
                <h3 className="text-xl font-semibold mb-4">Productos Disponibles</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[60vh] overflow-y-auto pr-2">
                    {products.map(p => (
                        <button key={p.id} onClick={() => addToCart(p)} className="bg-surface p-2 rounded-lg text-center hover:bg-primary/20 transition">
                            <img src={p.imageUrl} alt={p.name} className="w-full h-24 object-cover rounded-md mb-2"/>
                            <p className="text-sm font-semibold truncate">{p.name}</p>
                            <p className="text-xs text-primary">${p.price.toFixed(2)}</p>
                        </button>
                    ))}
                </div>
            </div>
            <div className="bg-surface p-4 rounded-lg h-fit">
                 <h3 className="text-xl font-semibold mb-4">Ticket Actual</h3>
                 <div className="space-y-2 mb-4 min-h-[100px] max-h-[40vh] overflow-y-auto">
                    {cart.length === 0 && <p className="text-on-surface-variant text-sm">Añade productos para empezar.</p>}
                    {cart.map(item => (
                        <div key={item.productId} className="flex justify-between items-center text-sm">
                            <div>
                                <p className="font-semibold">{item.name}</p>
                                <p className="text-on-surface-variant">${item.price.toFixed(2)}</p>
                            </div>
                            <input
                                type="number"
                                value={item.quantity}
                                // FIX: Use `|| 0` to prevent NaN when input is empty.
                                onChange={e => updateQuantity(item.productId, parseInt(e.target.value) || 0)}
                                className="w-16 bg-background border border-on-surface-variant/20 p-1 rounded text-center"
                            />
                        </div>
                    ))}
                 </div>
                 <div className="border-t border-on-surface-variant/20 pt-4">
                    <div className="flex justify-between font-bold text-lg mb-4">
                        <span>Total:</span>
                        <span>${total.toFixed(2)}</span>
                    </div>
                    <button onClick={handleRegisterSale} disabled={cart.length === 0} className="w-full bg-primary text-white py-2 rounded-md hover:bg-primary-dark transition disabled:bg-gray-500">
                        Registrar Venta
                    </button>
                 </div>
            </div>
            {showTicket && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={() => setShowTicket(null)}>
                    <div className="bg-white text-black p-6 rounded-lg w-full max-w-sm font-mono" onClick={e => e.stopPropagation()}>
                        <h2 className="text-2xl font-bold text-center mb-4">Evolución Tecnológica IA</h2>
                        <p className="text-sm text-center">ID Venta: {showTicket.id}</p>
                        <p className="text-sm text-center mb-4">Fecha: {new Date(showTicket.date).toLocaleString()}</p>
                        <div className="border-t border-b border-dashed border-black py-2 my-2 space-y-1">
                            {showTicket.items.map(item => (
                                <div key={item.productId} className="flex justify-between text-sm">
                                    <span>{item.quantity}x {item.name}</span>
                                    <span>${(item.quantity * item.price).toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-between font-bold text-lg mt-4">
                            <span>TOTAL:</span>
                            <span>${showTicket.total.toFixed(2)}</span>
                        </div>
                         <button onClick={() => setShowTicket(null)} className="w-full bg-blue-600 text-white py-2 rounded-md mt-6 hover:bg-blue-700">Cerrar</button>
                    </div>
                </div>
            )}
        </div>
    );
};

const SalesTab: React.FC<{ sales: Sale[] }> = ({ sales }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [analysis, setAnalysis] = useState('');
    const { addToast } = useToast();

    const handleAnalyze = async () => {
        setIsLoading(true);
        setAnalysis('');
        try {
            const result = await geminiService.analyzeSalesData(sales);
            setAnalysis(result);
        } catch(e) {
            addToast("Error al analizar las ventas.", "error");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div>
            <div className="p-4 bg-surface rounded-lg mb-6">
                 <h3 className="text-xl font-semibold mb-2">Análisis de Ventas con IA</h3>
                 <p className="text-on-surface-variant mb-4">Obtén información clave sobre tu rendimiento de ventas utilizando Gemini Pro.</p>
                 <button onClick={handleAnalyze} disabled={isLoading || sales.length === 0} className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-dark transition disabled:bg-gray-500">
                    {isLoading ? 'Analizando...' : 'Analizar Ventas con IA'}
                 </button>
                 {sales.length === 0 && <p className="text-sm text-yellow-400 mt-2">No hay ventas registradas para analizar.</p>}
            </div>

            {isLoading && <LoadingSpinner message="La IA está analizando los datos..." />}
            {analysis && (
                 <div className="p-4 bg-surface rounded-lg prose prose-invert max-w-none">
                    <h3 className="text-xl font-semibold">Informe de la IA:</h3>
                    {analysis.split('\n').map((line, i) => {
                         if (line.startsWith('###') || line.startsWith('##') || line.startsWith('#')) return <h4 key={i} className="font-bold mt-2">{line.replace(/#/g, '')}</h4>
                         if (line.startsWith('*') || line.startsWith('-') || /^\d+\./.test(line)) return <li key={i}>{line.substring(2)}</li>
                         return <p key={i} className="text-sm">{line}</p>
                    })}
                </div>
            )}

            <h3 className="text-xl font-semibold mb-4 mt-6">Historial de Ventas</h3>
            <div className="bg-surface rounded-lg max-h-[50vh] overflow-y-auto">
                <table className="w-full text-left">
                    <thead className="sticky top-0 bg-background">
                        <tr>
                            <th className="p-3">ID Venta</th>
                            <th className="p-3">Fecha</th>
                            <th className="p-3">Nº Artículos</th>
                            <th className="p-3">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sales.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-on-surface-variant">No hay ventas registradas.</td></tr>}
                        {sales.map(s => (
                            <tr key={s.id} className="border-t border-on-surface-variant/10">
                                <td className="p-3 text-sm">{s.id}</td>
                                <td className="p-3 text-sm">{new Date(s.date).toLocaleString()}</td>
                                <td className="p-3 text-sm">{s.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                                <td className="p-3 font-semibold text-primary">${s.total.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const CatalogTab: React.FC<{ products: Product[]; setProducts: React.Dispatch<React.SetStateAction<Product[]>> }> = ({ products, setProducts }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [aiInput, setAiInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { addToast } = useToast();

    const handleExport = () => {
        const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(products, null, 2))}`;
        const link = document.createElement("a");
        link.href = jsonString;
        link.download = "catalogo-evolucion-tecnologica.json";
        link.click();
    };
    
    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Reset input for re-selection
        event.target.value = '';

        const fileName = file.name.toLowerCase();

        // Check for Excel files explicitly and block them gracefully
        if (fileName.endsWith('.xls') || fileName.endsWith('.xlsx') || file.type.includes('spreadsheet') || file.type.includes('excel')) {
            addToast("Para archivos Excel, por favor guárdalos como PDF o CSV. La API no soporta Excel binario.", 'error');
            return;
        }

        // Importación de JSON nativa
        if (file.type === 'application/json' || fileName.endsWith('.json')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const text = e.target?.result as string;
                    const imported = JSON.parse(text);
                    if (Array.isArray(imported)) {
                        setProducts(imported);
                        addToast(`¡Catálogo importado con éxito! Se cargaron ${imported.length} productos.`, 'success');
                    } else throw new Error("Formato no válido.");
                } catch (error) { addToast(`Error al importar JSON: ${error}`, 'error'); }
            };
            reader.readAsText(file);
            return;
        }

        // Importación con IA (PDF, CSV, TXT, Imágenes)
        setIsLoading(true);
        try {
            let dataToSend = '';
            let mimeTypeToSend = file.type;

            // Manejo especial para archivos de TEXTO (CSV, TXT) para evitar error 400
            const isTextFile = fileName.endsWith('.csv') || fileName.endsWith('.txt') || file.type === 'text/csv' || file.type === 'text/plain';

            if (isTextFile) {
                // Leer como texto
                dataToSend = await fileToText(file);
                // Asegurar que enviamos un mimetype de texto limpio
                mimeTypeToSend = 'text/plain'; 
            } else {
                // Leer como binario (PDF, Imagen)
                const { base64 } = await fileToBase64(file);
                dataToSend = base64;
                // Fallback para PDF si el navegador no detecta el tipo
                if (fileName.endsWith('.pdf') && !mimeTypeToSend) mimeTypeToSend = 'application/pdf';
            }

            const importedProducts = await geminiService.parseCatalogFileWithAI(dataToSend, mimeTypeToSend);
            
            setProducts(prev => {
                    const newSet = [...prev];
                    importedProducts.forEach(np => {
                        const idx = newSet.findIndex(p => p.id === np.id);
                        if (idx !== -1) newSet[idx] = np;
                        else newSet.push(np);
                    });
                    return newSet;
            });

            addToast(`¡Archivo analizado con éxito! Se han extraído ${importedProducts.length} productos.`, 'success');
        } catch (error: any) {
            console.error(error);
            addToast(`Error al procesar el archivo: ${error.message}`, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAiImport = async () => {
        if (!aiInput.trim()) return;
        setIsLoading(true);
        try {
            const newProducts = await geminiService.parseProductListWithAI(aiInput, products);
            setProducts(prev => [...prev, ...newProducts]);
            addToast(`¡Catálogo importado con IA! Se encontraron ${newProducts.length} productos.`, 'success');
            setAiInput('');
        } catch(e: any) {
            addToast(`Error en la importación con IA: ${e.message}`, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="grid md:grid-cols-2 gap-6">
             <div className="bg-surface p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-2">Gestión de Archivos</h3>
                <p className="text-on-surface-variant mb-4 text-sm">Importa tu catálogo desde JSON, CSV o PDF usando IA. (Para Excel, guarda como CSV o PDF).</p>
                
                {isLoading ? (
                    <LoadingSpinner message="Analizando documento con IA..." />
                ) : (
                    <div className="flex flex-col gap-4">
                        <input 
                            type="file" 
                            accept=".json, .pdf, .csv, .xls, .xlsx, .txt" 
                            ref={fileInputRef} 
                            onChange={handleFileChange} 
                            className="hidden" 
                        />
                        <button onClick={() => fileInputRef.current?.click()} className="bg-primary text-white px-4 py-3 rounded-md hover:bg-primary-dark transition flex items-center justify-center font-semibold">
                             <Icon name="upload" className="mr-2" /> Importar Archivo (PDF, CSV, JSON)
                        </button>
                        <button onClick={handleExport} className="bg-surface border border-primary text-primary px-4 py-3 rounded-md hover:bg-primary/10 transition flex items-center justify-center font-semibold">
                            <Icon name="check" className="mr-2" /> Exportar JSON Actual
                        </button>
                    </div>
                )}
            </div>

            <div className="bg-surface p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-2">Importador de Texto con IA</h3>
                <p className="text-on-surface-variant mb-4 text-sm">Pega una lista de productos desordenada. La IA la interpretará.</p>
                <textarea 
                    value={aiInput}
                    onChange={e => setAiInput(e.target.value)}
                    rows={5}
                    placeholder="Ej: 3 Procesadores QuantumCore i9, 2 Tarjetas Gráficas Nebula RTX 5090..."
                    className="w-full bg-background border border-on-surface-variant/20 rounded-md p-2 mb-4"
                    disabled={isLoading}
                />
                <button onClick={handleAiImport} disabled={isLoading} className="w-full bg-secondary text-white py-2 rounded-md hover:bg-opacity-80 transition disabled:bg-gray-500">
                    {isLoading ? 'Procesando...' : 'Interpretar Texto con IA'}
                </button>
            </div>
        </div>
    );
};

// FIX: Update prop type to allow passing state updater functions, which fixes the type error when calling setProducts with a function.
const PricingTab: React.FC<{ products: Product[]; setProducts: React.Dispatch<React.SetStateAction<Product[]>> }> = ({ products, setProducts }) => {
    const [adjustment, setAdjustment] = useState<Record<string, number>>({ global: 0 });
    const categories = useMemo(() => [...new Set(products.map(p => p.category))], [products]);
    const { addToast } = useToast();

    const handleApply = (scope: 'global' | string) => {
        const percentage = adjustment[scope] || 0;
        if (percentage === 0) return;

        setProducts(prev => prev.map(p => {
            if (scope === 'global' || p.category === scope) {
                const newPrice = p.price * (1 + percentage / 100);
                return { ...p, price: Math.round(newPrice * 100) / 100 };
            }
            return p;
        }));
        addToast(`Precios ajustados en un ${percentage}% para ${scope === 'global' ? 'todos los productos' : scope}.`, 'success');
    };

    return (
        <div className="bg-surface p-4 rounded-lg">
            <h3 className="text-xl font-semibold mb-4">Ajuste de Precios Global</h3>
            <div className="space-y-4">
                {/* Global Adjustment */}
                <div className="flex items-center gap-4 p-3 bg-background rounded">
                    <label className="font-semibold flex-1">Todos los productos</label>
                    {/* FIX: Use `|| 0` to prevent NaN when input is empty. */}
                    <input type="number" value={adjustment.global || ''} onChange={e => setAdjustment(p => ({...p, global: parseInt(e.target.value) || 0}))} className="w-24 bg-surface p-2 rounded" placeholder="%"/>
                    <button onClick={() => handleApply('global')} className="bg-primary text-white px-4 py-2 rounded">Aplicar</button>
                </div>
                {/* Category Adjustments */}
                {categories.map(cat => (
                     <div key={cat} className="flex items-center gap-4 p-3 bg-background rounded">
                        <label className="font-semibold flex-1">{cat}</label>
                        {/* FIX: Use `|| 0` to prevent NaN when input is empty. */}
                        <input type="number" value={adjustment[cat] || ''} onChange={e => setAdjustment(p => ({...p, [cat]: parseInt(e.target.value) || 0}))} className="w-24 bg-surface p-2 rounded" placeholder="%"/>
                        <button onClick={() => handleApply(cat)} className="bg-secondary text-white px-4 py-2 rounded">Aplicar</button>
                    </div>
                ))}
            </div>
        </div>
    );
};


// --- Main Dashboard Component ---

export const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
    const [activeTab, setActiveTab] = useState<AdminTab>('pos');

    const tabs: { id: AdminTab, name: string }[] = [
        { id: 'pos', name: 'Punto de Venta' },
        { id: 'sales', name: 'Análisis de Ventas' },
        { id: 'catalog', name: 'Gestión de Catálogo' },
        { id: 'pricing', name: 'Ajuste de Precios' }
    ];

    const renderContent = () => {
        switch (activeTab) {
            case 'pos': return <PosTab products={props.products} addSale={props.addSale} />;
            case 'sales': return <SalesTab sales={props.sales} />;
            case 'catalog': return <CatalogTab products={props.products} setProducts={props.setProducts} />;
            case 'pricing': return <PricingTab products={props.products} setProducts={props.setProducts} />;
            default: return null;
        }
    };

    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold mb-6">Panel de Administrador</h1>
            <div className="flex border-b border-on-surface-variant/20 mb-6">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 font-semibold transition-colors ${activeTab === tab.id ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant hover:text-white'}`}
                    >
                        {tab.name}
                    </button>
                ))}
            </div>
            <div>
                {renderContent()}
            </div>
        </div>
    );
};
