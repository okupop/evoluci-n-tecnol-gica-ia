
import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Product, CartItem, GroundingChunk, Sale } from './types';
import { products as initialProducts } from './data/products';
import { useCart } from './hooks/useCart';
import { useWishlist } from './hooks/useWishlist';
import { useCompare } from './hooks/useCompare';
import { Icon } from './components/Icon';
import { LoadingSpinner } from './components/LoadingSpinner';
import * as geminiService from './services/geminiService';
import { GenerateContentResponse } from '@google/genai';
import { ChatBot } from './components/ChatBot';
import { VoiceAssistant } from './components/VoiceAssistant';
import { AiTools } from './components/AiTools';
import { AdminDashboard } from './components/AdminDashboard';
import { WishlistView } from './components/WishlistView';
import { CompareView } from './components/CompareView';
import { useToast } from './components/Toast';
import { LogoGenerator } from './components/LogoGenerator';
import { FeaturedProducts } from './components/FeaturedProducts';
import { Pagination } from './components/Pagination';


// --- Helper Components defined outside App to prevent re-renders ---

interface FlyingImageProps {
    animator: { imageUrl: string, startRect: DOMRect };
    cartIconRef: React.RefObject<HTMLElement>;
    onAnimationEnd: () => void;
}
const FlyingImage: React.FC<FlyingImageProps> = ({ animator, cartIconRef, onAnimationEnd }) => {
    const { imageUrl, startRect } = animator;
    const elRef = useRef<HTMLImageElement>(null);

    useEffect(() => {
        const flyingImage = elRef.current;
        const cartIcon = cartIconRef.current;
        if (!flyingImage || !cartIcon) return;

        const cartRect = cartIcon.getBoundingClientRect();

        // Initial position
        flyingImage.style.left = `${startRect.left}px`;
        flyingImage.style.top = `${startRect.top}px`;
        flyingImage.style.width = `${startRect.width}px`;
        flyingImage.style.height = `${startRect.height}px`;

        // Animate to cart
        requestAnimationFrame(() => {
            flyingImage.style.left = `${cartRect.left + cartRect.width / 2}px`;
            flyingImage.style.top = `${cartRect.top + cartRect.height / 2}px`;
            flyingImage.style.width = '0px';
            flyingImage.style.height = '0px';
            flyingImage.style.opacity = '0.5';
        });

        const handleTransitionEnd = () => {
            onAnimationEnd();
        };
        flyingImage.addEventListener('transitionend', handleTransitionEnd);

        return () => {
            flyingImage.removeEventListener('transitionend', handleTransitionEnd);
        };
    }, [animator, cartIconRef, onAnimationEnd, startRect]);

    return (
        <img
            ref={elRef}
            src={imageUrl}
            className="fixed rounded-lg z-[9999] transition-all duration-700 ease-in-out"
            style={{ opacity: 1 }}
        />
    );
};

interface HeaderProps {
    onNavigate: (view: View, data?: any) => void;
    cartCount: number;
    wishlistCount: number;
    onSearch: (query: string) => void;
    isAdmin: boolean;
    onToggleAdmin: () => void;
    cartIconRef: React.RefObject<HTMLButtonElement>;
    logoUrl: string | null;
    onGenerateLogoClick: () => void;
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
}
const Header: React.FC<HeaderProps> = ({ onNavigate, cartCount, wishlistCount, onSearch, isAdmin, onToggleAdmin, cartIconRef, logoUrl, onGenerateLogoClick, theme, onToggleTheme }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [isAnimating, setIsAnimating] = useState(false);
    const prevCartCount = useRef(cartCount);

    useEffect(() => {
        if (cartCount > prevCartCount.current) {
            setIsAnimating(true);
            const timer = setTimeout(() => setIsAnimating(false), 300); // Duration of animation
            return () => clearTimeout(timer);
        }
        prevCartCount.current = cartCount;
    }, [cartCount]);


    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        onSearch(searchQuery);
    };
    
    return (
        <header className="bg-surface/80 backdrop-blur-md sticky top-0 z-50 shadow-lg border-b border-on-surface-variant/10">
            <nav className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-20">
                <div className="cursor-pointer flex items-center gap-3" onClick={() => onNavigate('home')}>
                    {logoUrl && <img src={logoUrl} alt="Logo de la tienda" className="h-10 w-10 object-contain rounded-md" />}
                    <h1 className="text-2xl font-bold text-primary">Evolución Tecnológica IA</h1>
                </div>
                <div className="hidden md:flex flex-1 max-w-lg mx-8">
                    <form onSubmit={handleSearch} className="w-full flex">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar productos..."
                            className="w-full bg-background border border-on-surface-variant/20 rounded-l-md px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none text-on-surface placeholder-on-surface-variant"
                        />
                        <button type="submit" className="bg-primary text-white px-4 rounded-r-md hover:bg-primary-dark transition-colors">
                            <Icon name="search" />
                        </button>
                    </form>
                </div>
                <div className="flex items-center space-x-4">
                    <button onClick={onToggleTheme} className="text-on-surface-variant hover:text-primary transition-colors" aria-label={theme === 'light' ? "Activar modo oscuro" : "Activar modo claro"} title={theme === 'light' ? "Modo Oscuro" : "Modo Claro"}>
                        <Icon name={theme === 'light' ? 'moon' : 'sun'} />
                    </button>

                    {isAdmin && (
                        <button onClick={() => onNavigate('admin')} className="bg-primary text-white px-3 py-2 rounded-md hover:bg-primary-dark transition-colors text-sm font-semibold">
                            Admin Dashboard
                        </button>
                    )}
                    <label title="Activar modo administrador" className="flex items-center cursor-pointer">
                      <span className="mr-2 text-sm text-on-surface-variant hidden sm:inline">Admin</span>
                      <div className="relative">
                        <input type="checkbox" checked={isAdmin} onChange={onToggleAdmin} className="sr-only" />
                        <div className="block bg-surface border border-on-surface-variant/30 w-10 h-6 rounded-full"></div>
                        <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isAdmin ? 'transform translate-x-4 bg-primary' : 'bg-on-surface-variant'}`}></div>
                      </div>
                    </label>
                    {isAdmin && (
                        <button onClick={onGenerateLogoClick} className="text-on-surface-variant hover:text-primary transition-colors" title="Gestionar Logo">
                            <Icon name="brush" />
                        </button>
                    )}
                    <VoiceAssistant />
                     <button onClick={() => onNavigate('wishlist')} className="relative text-on-surface-variant hover:text-primary transition-colors">
                        <Icon name="heart" />
                        {wishlistCount > 0 && (
                            <span className="absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">{wishlistCount}</span>
                        )}
                    </button>
                    <button ref={cartIconRef} onClick={() => onNavigate('cart')} className="relative text-on-surface-variant hover:text-primary transition-colors">
                        <Icon name="cart" />
                        {cartCount > 0 && (
                            <span className={`absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center ${isAnimating ? 'animate-pop' : ''}`}>{cartCount}</span>
                        )}
                    </button>
                </div>
            </nav>
        </header>
    );
};

interface ProductCardProps {
  product: Product;
  onViewProduct: (product: Product) => void;
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: number) => boolean;
  toggleCompare: (product: Product) => void;
  isInCompare: (productId: number) => boolean;
  onAddToCart: (product: Product, imageElement: HTMLImageElement) => void;
  onBuyNow: (product: Product) => void;
}
const ProductCard: React.FC<ProductCardProps> = ({ product, onViewProduct, toggleWishlist, isInWishlist, toggleCompare, isInCompare, onAddToCart, onBuyNow }) => {
    const isWished = isInWishlist(product.id);
    const isCompared = isInCompare(product.id);
    const imgRef = useRef<HTMLImageElement>(null);

    return (
        <div onClick={() => onViewProduct(product)} className="bg-surface rounded-lg overflow-hidden shadow-lg hover:shadow-primary/50 transition-shadow duration-300 flex flex-col group cursor-pointer border border-on-surface-variant/10">
            <div className="overflow-hidden relative">
                <img ref={imgRef} src={product.imageUrl} alt={product.name} className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300" />
                 <button
                    onClick={(e) => { e.stopPropagation(); toggleWishlist(product); }}
                    className={`absolute top-2 right-2 p-2 rounded-full transition-colors bg-black/40 text-white hover:bg-black/60`}
                    aria-label={isWished ? "Quitar de la lista de deseos" : "Añadir a la lista de deseos"}
                >
                   <Icon name="heart" className={`w-5 h-5 transition-colors ${isWished ? 'text-red-500 fill-red-500' : 'text-white'}`} />
                </button>
            </div>
            <div className="p-4 flex flex-col flex-grow">
              <h3 className="text-lg font-semibold text-on-surface truncate">{product.name}</h3>
              <p className="text-sm text-on-surface-variant">{product.category}</p>
              <div className="mt-auto pt-4">
                <p className="text-xl font-bold text-primary">${product.price.toFixed(2)}</p>
                <div className="w-full mt-2 flex items-center space-x-2">
                    <button onClick={(e) => { e.stopPropagation(); onBuyNow(product); }} className="flex-grow text-sm border border-primary text-primary py-2 rounded-md hover:bg-primary/10 transition-colors">
                      Comprar Ahora
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); if (imgRef.current) onAddToCart(product, imgRef.current); }} className="flex-grow text-sm bg-primary text-white py-2 rounded-md hover:bg-primary-dark transition-colors">
                      Añadir
                    </button>
                     <button
                        onClick={(e) => { e.stopPropagation(); toggleCompare(product); }}
                        className={`flex-shrink-0 p-2 rounded-md border-2 transition-colors ${isCompared ? 'bg-primary/20 border-primary text-primary' : 'border-on-surface-variant/20 text-on-surface-variant hover:border-primary hover:text-primary'}`}
                        aria-label={isCompared ? "Quitar de la comparación" : "Añadir a la comparación"}
                        title={isCompared ? "Quitar de la comparación" : "Añadir a la comparación"}
                    >
                        <Icon name="compare" className="w-5 h-5" />
                    </button>
                </div>
              </div>
            </div>
        </div>
    );
};

const RelatedProductCard: React.FC<{ product: Product; onViewProduct: (product: Product) => void }> = ({ product, onViewProduct }) => (
    <div onClick={() => onViewProduct(product)} className="bg-surface rounded-lg overflow-hidden shadow-lg hover:shadow-primary/50 transition-shadow duration-300 flex flex-col group cursor-pointer border border-on-surface-variant/10">
        <div className="overflow-hidden">
            <img src={product.imageUrl} alt={product.name} className="w-full h-32 object-cover group-hover:scale-110 transition-transform duration-300" />
        </div>
        <div className="p-3">
            <h4 className="text-md font-semibold text-on-surface truncate group-hover:text-primary">{product.name}</h4>
            <p className="text-lg font-bold text-primary mt-1">${product.price.toFixed(2)}</p>
        </div>
    </div>
);

const ProductDetail: React.FC<{ product: Product; allProducts: Product[]; onAddToCart: (product: Product, quantity: number) => void; onBack: () => void; onViewProduct: (product: Product) => void; isAdmin: boolean; toggleWishlist: (product: Product) => void; isInWishlist: (productId: number) => boolean; onBuyNow: (product: Product, quantity: number) => void; }> = ({ product, allProducts, onAddToCart, onBack, onViewProduct, isAdmin, toggleWishlist, isInWishlist, onBuyNow }) => {
    const [quantity, setQuantity] = useState(1);
    const [currentPrice, setCurrentPrice] = useState(product.price);
    const [discountApplied, setDiscountApplied] = useState(false);
    const isWished = isInWishlist(product.id);

    useEffect(() => {
        let price = product.price;
        let applied = false;
        if (product.wholesalePrice && quantity >= product.wholesalePrice.quantity) {
            price = product.price * (1 - product.wholesalePrice.percentageDiscount / 100);
            applied = true;
        }
        setCurrentPrice(price);
        setDiscountApplied(applied);
    }, [quantity, product]);

    const relatedProducts = allProducts.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);

    return (
        <div className="container mx-auto p-4 md:p-8">
            <button onClick={onBack} className="mb-4 text-primary hover:underline">&larr; Volver a la tienda</button>
            <div className="grid md:grid-cols-2 gap-8">
                <div>
                    <img src={product.imageUrl} alt={product.name} className="w-full rounded-lg shadow-lg" />
                </div>
                <div>
                    <h1 className="text-4xl font-bold mb-2 text-on-surface">{product.name}</h1>
                    <p className="text-lg text-on-surface-variant mb-4">{product.category}</p>
                    <p className="text-on-surface mb-6">{product.description}</p>
                    
                    <div className="bg-surface p-4 rounded-lg mb-6 border border-on-surface-variant/10">
                        <h3 className="text-xl font-semibold mb-2 text-on-surface">Especificaciones</h3>
                        <ul className="list-disc list-inside space-y-1 text-on-surface-variant">
                            {Object.entries(product.specs).map(([key, value]) => (
                                <li key={key}><strong className="text-on-surface">{key}:</strong> {value}</li>
                            ))}
                        </ul>
                    </div>

                    <div className="bg-surface p-4 rounded-lg mb-6 border border-on-surface-variant/10">
                        <div className="flex items-center justify-between mb-2">
                           <span className="text-3xl font-bold text-primary">${currentPrice.toFixed(2)}</span>
                           {product.price !== currentPrice && <span className="text-lg font-bold text-gray-400 line-through">${product.price.toFixed(2)}</span>}
                        </div>
                        {discountApplied && product.wholesalePrice && (
                            <p className="text-green-500 text-sm mb-2">¡Descuento del {product.wholesalePrice.percentageDiscount}% por cantidad aplicado!</p>
                        )}
                         {product.wholesalePrice && (
                            <p className="text-sm text-on-surface-variant">Compra {product.wholesalePrice.quantity} o más y obtén un {product.wholesalePrice.percentageDiscount}% de descuento.</p>
                        )}
                    </div>
                    
                    <div className="flex items-center space-x-4">
                        <input type="number" value={quantity} onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))} className="w-20 bg-background border border-on-surface-variant/20 p-2 rounded-md text-center text-on-surface" />
                        <button onClick={() => onAddToCart(product, quantity)} className="flex-1 border border-on-surface-variant/50 text-on-surface-variant py-3 rounded-md hover:bg-surface transition-colors font-semibold">
                            Añadir al Carrito
                        </button>
                         <button onClick={() => onBuyNow(product, quantity)} className="flex-1 bg-primary text-white py-3 rounded-md hover:bg-primary-dark transition-colors font-semibold">
                            Comprar Ahora
                        </button>
                        <button 
                            onClick={() => toggleWishlist(product)}
                            className={`p-3 rounded-md border-2 transition-colors ${isWished ? 'bg-red-500/20 border-red-500 text-red-500' : 'border-on-surface-variant/20 text-on-surface-variant hover:border-red-500 hover:text-red-500'}`}
                            aria-label={isWished ? "Quitar de la lista de deseos" : "Añadir a la lista de deseos"}
                        >
                            <Icon name="heart" className={`w-6 h-6 ${isWished ? 'fill-red-500' : ''}`} />
                        </button>
                    </div>
                </div>
            </div>
            <AiTools product={product} isAdmin={isAdmin} />
            
            {relatedProducts.length > 0 && (
                <div className="mt-12 border-t-2 border-primary/20 pt-8">
                    <h2 className="text-3xl font-bold mb-6 text-center text-on-surface">Productos Relacionados</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {relatedProducts.map(p => (
                            <RelatedProductCard key={p.id} product={p} onViewProduct={onViewProduct} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

const CartView: React.FC<{ cartItems: CartItem[]; onUpdateQuantity: (id: number, qty: number) => void; onRemove: (id: number) => void; onBack: () => void; total: number; onCheckout: () => void }> = ({ cartItems, onUpdateQuantity, onRemove, onBack, total, onCheckout }) => (
    <div className="container mx-auto p-4 md:p-8">
        <button onClick={onBack} className="mb-4 text-primary hover:underline">&larr; Seguir comprando</button>
        <h1 className="text-3xl font-bold mb-6 text-on-surface">Tu Carrito</h1>
        {cartItems.length === 0 ? (
            <p className="text-on-surface">Tu carrito está vacío.</p>
        ) : (
            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-4">
                    {cartItems.map(item => (
                        <div key={item.id} className="bg-surface p-4 rounded-lg flex items-center justify-between shadow border border-on-surface-variant/10">
                            <div className="flex items-center space-x-4">
                                <img src={item.imageUrl} alt={item.name} className="w-20 h-20 object-cover rounded" />
                                <div>
                                    <p className="font-semibold text-on-surface">{item.name}</p>
                                    <p className="text-sm text-on-surface-variant">${item.price.toFixed(2)}</p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-4">
                                {/* FIX: Ensure parseInt provides a fallback value (0) to prevent NaN when the input is empty. This prevents corrupting the cart state. */}
                                <input type="number" value={item.quantity} onChange={e => onUpdateQuantity(item.id, parseInt(e.target.value) || 0)} className="w-16 bg-background border border-on-surface-variant/20 p-1 rounded text-center text-on-surface" />
                                <button onClick={() => onRemove(item.id)} className="text-red-500 hover:text-red-400">
                                    <Icon name="close" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="bg-surface p-6 rounded-lg shadow h-fit border border-on-surface-variant/10">
                    <h2 className="text-2xl font-semibold mb-4 text-on-surface">Resumen</h2>
                    <div className="flex justify-between mb-6 text-on-surface">
                        <span>Subtotal</span>
                        <span className="font-bold">${total.toFixed(2)}</span>
                    </div>
                    <button onClick={onCheckout} className="w-full bg-primary text-white py-3 rounded-md hover:bg-primary-dark transition-colors font-semibold">
                        Proceder al Pago
                    </button>
                </div>
            </div>
        )}
    </div>
);

const SearchResults: React.FC<{ query: string; results: Product[]; onBack: () => void; onViewProduct: (product: Product) => void; toggleWishlist: (product: Product) => void; isInWishlist: (productId: number) => boolean; toggleCompare: (product: Product) => void; isInCompare: (productId: number) => boolean; onAddToCart: (product: Product, imageElement: HTMLImageElement) => void; onBuyNow: (product: Product) => void; }> = ({ query, results, onBack, onViewProduct, toggleWishlist, isInWishlist, toggleCompare, isInCompare, onAddToCart, onBuyNow }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [aiResponse, setAiResponse] = useState<GenerateContentResponse | null>(null);
    const { addToast } = useToast();

    const handleWebSearch = async () => {
        setIsLoading(true);
        setAiResponse(null);
        try {
            const response = await geminiService.searchWeb(`Busca información, reseñas y precios recientes para: "${query}"`);
            setAiResponse(response);
        } catch (error) {
            console.error("Error en la búsqueda web con IA:", error);
            addToast("Hubo un error al buscar en la web.", 'error');
        } finally {
            setIsLoading(false);
        }
    };
    
    const groundingChunks: GroundingChunk[] = aiResponse?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    return (
        <div className="container mx-auto p-4 md:p-8">
            <button onClick={onBack} className="mb-4 text-primary hover:underline">&larr; Volver</button>
            <h1 className="text-3xl font-bold mb-6 text-on-surface">Resultados para: "{query}"</h1>
            {results.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {results.map(p => <ProductCard key={p.id} product={p} onViewProduct={onViewProduct} toggleWishlist={toggleWishlist} isInWishlist={isInWishlist} toggleCompare={toggleCompare} isInCompare={isInCompare} onAddToCart={onAddToCart} onBuyNow={onBuyNow} />)}
                </div>
            ) : (
                <p className="text-on-surface">No se encontraron productos en nuestra tienda.</p>
            )}

            <div className="mt-12 p-6 bg-surface rounded-lg border border-on-surface-variant/10">
                <h2 className="text-2xl font-semibold mb-4 flex items-center text-on-surface"><Icon name="ai" className="mr-2"/> ¿No encontraste lo que buscabas?</h2>
                <p className="mb-4 text-on-surface-variant">Usa nuestra IA para buscar la información más reciente en la web.</p>
                {isLoading ? <LoadingSpinner message="Buscando en la web..." /> : (
                    <button onClick={handleWebSearch} className="bg-primary text-white px-6 py-2 rounded-md hover:bg-primary-dark transition-colors">
                        Buscar en la web con Gemini
                    </button>
                )}
                {aiResponse && (
                    <div className="mt-6 prose prose-invert max-w-none text-on-surface">
                        <h3 className="text-xl font-semibold">Resultados de la IA:</h3>
                        <p className="whitespace-pre-wrap">{aiResponse.text}</p>
                         {groundingChunks.length > 0 && (
                            <div className="mt-4">
                                <h4 className="font-semibold">Fuentes:</h4>
                                <ul className="list-disc pl-5">
                                    {groundingChunks.map((chunk, index) => chunk.web && (
                                        <li key={index}>
                                            <a href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{chunk.web.title}</a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

const CheckoutView: React.FC<{ items: CartItem[]; onConfirmPurchase: (items: CartItem[], total: number) => void; onBack: () => void; }> = ({ items, onConfirmPurchase, onBack }) => {
    const { addToast } = useToast();
    const [isProcessing, setIsProcessing] = useState(false);
    const [cardInfo, setCardInfo] = useState({
        number: '',
        expiry: '',
        cvc: '',
        name: ''
    });
    const [errors, setErrors] = useState<Record<string, string>>({});

    const total = items.reduce((sum, item) => {
        let itemPrice = item.price;
        if (item.wholesalePrice && item.quantity >= item.wholesalePrice.quantity) {
            itemPrice = item.price * (1 - item.wholesalePrice.percentageDiscount / 100);
        }
        return sum + itemPrice * item.quantity;
    }, 0);

    const validate = (name: string, value: string): string => {
        switch (name) {
            case 'name':
                return value.trim() ? '' : 'El nombre es obligatorio.';
            case 'number':
                return value.replace(/\s/g, '').length === 16 ? '' : 'El número debe tener 16 dígitos.';
            case 'expiry': {
                if (!/^\d{2}\/\d{2}$/.test(value)) {
                    return 'El formato debe ser MM/AA.';
                }
                const [monthStr, yearStr] = value.split('/');
                const month = parseInt(monthStr, 10);
                const year = parseInt(yearStr, 10);
                if (month < 1 || month > 12) {
                    return 'Mes inválido.';
                }
                const currentYear = new Date().getFullYear() % 100;
                const currentMonth = new Date().getMonth() + 1;
                if (year < currentYear || (year === currentYear && month < currentMonth)) {
                    return 'La fecha ha expirado.';
                }
                return '';
            }
            case 'cvc':
                return value.length >= 3 && value.length <= 4 ? '' : 'El CVC debe tener 3-4 dígitos.';
            default:
                return '';
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        let formattedValue = value;
        
        // Auto-formatting logic
        if (name === 'number') {
            formattedValue = value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
            if (formattedValue.length > 19) formattedValue = formattedValue.substring(0, 19);
        } else if (name === 'expiry') {
            formattedValue = value.replace(/\D/g, '').replace(/(\d{2})(\d{0,2})/, '$1/$2').trim();
            if (formattedValue.length > 5) formattedValue = formattedValue.substring(0, 5);
        } else if (name === 'cvc') {
            formattedValue = value.replace(/\D/g, '');
            if (formattedValue.length > 4) formattedValue = formattedValue.substring(0, 4);
        }

        setCardInfo(prev => ({ ...prev, [name]: formattedValue }));
        
        const error = validate(name, formattedValue);
        setErrors(prev => ({ ...prev, [name]: error }));
    };

    const handlePaymentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const newErrors: Record<string, string> = {};
        let formIsValid = true;
        
        Object.keys(cardInfo).forEach((k) => {
            const key = k as keyof typeof cardInfo;
            const error = validate(k, cardInfo[key]);
            if (error) {
                newErrors[k] = error;
                formIsValid = false;
            }
        });

        setErrors(newErrors);
        if (!formIsValid) return;

        setIsProcessing(true);
        setTimeout(() => {
            // 95% success rate simulation
            if (Math.random() > 0.05 || cardInfo.number.includes('4242')) { // Common test card
                onConfirmPurchase(items, total);
            } else {
                addToast('Pago fallido. Por favor, verifica los datos de tu tarjeta.', 'error');
                setIsProcessing(false);
            }
        }, 2500);
    };

    return (
        <div className="container mx-auto p-4 md:p-8 max-w-4xl">
            <button onClick={onBack} className="mb-4 text-primary hover:underline">&larr; Volver al carrito</button>
            <h1 className="text-3xl font-bold mb-6 text-on-surface">Finalizar Compra</h1>
            <form onSubmit={handlePaymentSubmit}>
                <div className="grid lg:grid-cols-2 gap-8">
                    {/* Payment Form Fields */}
                    <div className="bg-surface p-6 rounded-lg shadow space-y-4 order-2 lg:order-1 border border-on-surface-variant/10">
                        <h2 className="text-2xl font-semibold mb-4 text-on-surface">Información de Pago</h2>
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-on-surface-variant mb-1">Nombre en la tarjeta</label>
                            <input type="text" id="name" name="name" value={cardInfo.name} onChange={handleInputChange} className={`w-full bg-background border ${errors.name ? 'border-red-500' : 'border-on-surface-variant/20'} rounded-md p-2 text-on-surface`} autoComplete="cc-name" />
                            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                        </div>
                        <div>
                            <label htmlFor="number" className="block text-sm font-medium text-on-surface-variant mb-1">Número de la tarjeta</label>
                            <input type="text" id="number" name="number" value={cardInfo.number} onChange={handleInputChange} className={`w-full bg-background border ${errors.number ? 'border-red-500' : 'border-on-surface-variant/20'} rounded-md p-2 text-on-surface`} placeholder="0000 0000 0000 0000" autoComplete="cc-number" />
                            {errors.number && <p className="text-red-500 text-xs mt-1">{errors.number}</p>}
                        </div>
                        <div className="flex gap-4">
                           <div className="flex-1">
                                <label htmlFor="expiry" className="block text-sm font-medium text-on-surface-variant mb-1">Vencimiento</label>
                                <input type="text" id="expiry" name="expiry" value={cardInfo.expiry} onChange={handleInputChange} className={`w-full bg-background border ${errors.expiry ? 'border-red-500' : 'border-on-surface-variant/20'} rounded-md p-2 text-on-surface`} placeholder="MM/AA" autoComplete="cc-exp" />
                                {errors.expiry && <p className="text-red-500 text-xs mt-1">{errors.expiry}</p>}
                           </div>
                           <div className="flex-1">
                                <label htmlFor="cvc" className="block text-sm font-medium text-on-surface-variant mb-1">CVC</label>
                                <input type="text" id="cvc" name="cvc" value={cardInfo.cvc} onChange={handleInputChange} className={`w-full bg-background border ${errors.cvc ? 'border-red-500' : 'border-on-surface-variant/20'} rounded-md p-2 text-on-surface`} placeholder="123" autoComplete="cc-csc" />
                                {errors.cvc && <p className="text-red-500 text-xs mt-1">{errors.cvc}</p>}
                           </div>
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="bg-surface p-6 rounded-lg shadow h-fit order-1 lg:order-2 border border-on-surface-variant/10">
                        <h2 className="text-2xl font-semibold mb-4 text-on-surface">Resumen del Pedido</h2>
                        <div className="space-y-2 mb-4 max-h-60 overflow-y-auto pr-2">
                            {items.map(item => (
                                <div key={item.id} className="flex justify-between items-center text-sm text-on-surface">
                                    <div className="flex items-center gap-3">
                                        <img src={item.imageUrl} alt={item.name} className="w-12 h-12 object-cover rounded"/>
                                        <div>
                                          <p>{item.name}</p>
                                          <p className="text-on-surface-variant">{item.quantity} x ${item.price.toFixed(2)}</p>
                                        </div>
                                    </div>
                                    <span className="font-semibold">${(item.quantity * item.price).toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                        <div className="border-t border-on-surface-variant/20 pt-4">
                            <div className="flex justify-between font-bold text-xl mb-6 text-on-surface">
                                <span>Total</span>
                                <span className="text-primary">${total.toFixed(2)}</span>
                            </div>
                            <button 
                                type="submit"
                                disabled={isProcessing}
                                className="w-full bg-primary text-white py-3 rounded-md hover:bg-primary-dark transition-colors font-semibold text-lg flex items-center justify-center disabled:bg-gray-500 disabled:cursor-not-allowed min-h-[52px]"
                            >
                                {isProcessing ? (
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                                ) : `Pagar $${total.toFixed(2)}`}
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
};

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
}
const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[10000]" onClick={onClose} aria-modal="true" role="dialog">
            <div className="bg-surface p-6 rounded-lg shadow-xl w-full max-w-md border border-on-surface-variant/10" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-on-surface">{title}</h2>
                    <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface" aria-label="Cerrar modal">
                        <Icon name="close" />
                    </button>
                </div>
                <div className="text-on-surface-variant">{children}</div>
            </div>
        </div>
    );
};

interface CompareBarProps {
    items: Product[];
    onClear: () => void;
    onCompare: () => void;
    onRemove: (productId: number) => void;
}
const CompareBar: React.FC<CompareBarProps> = ({ items, onClear, onCompare, onRemove }) => {
    const elRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = elRef.current;
        if (el) {
            requestAnimationFrame(() => {
                el.style.transform = 'translateY(0)';
            });
        }
    }, []);

    return (
        <div ref={elRef} className="fixed bottom-0 left-0 right-0 bg-surface/95 backdrop-blur-sm shadow-[0_-4px_10px_-1px_rgba(0,0,0,0.1)] z-[60] transform translate-y-full transition-transform duration-300 ease-in-out border-t border-on-surface-variant/10">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
                <div className="flex items-center gap-4 overflow-hidden">
                    <h3 className="text-lg font-semibold hidden sm:block flex-shrink-0 text-on-surface">Comparar</h3>
                    <div className="flex items-center gap-2">
                        {items.map(item => (
                            <div key={item.id} className="relative group flex-shrink-0">
                                <img src={item.imageUrl} alt={item.name} className="w-12 h-12 object-cover rounded-md" />
                                <button onClick={() => onRemove(item.id)} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" title={`Quitar ${item.name}`}>
                                    <Icon name="close" className="w-3 h-3"/>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                    <button onClick={onCompare} className="bg-primary text-white px-6 py-2 rounded-md hover:bg-primary-dark transition-colors font-semibold">
                        Comparar ({items.length})
                    </button>
                    <button onClick={onClear} className="text-on-surface-variant hover:text-on-surface transition-colors">
                        Limpiar
                    </button>
                </div>
            </div>
        </div>
    );
};


const Footer: React.FC = () => {
    const [isLoading, setIsLoading] = useState(false);
    const [mapResponse, setMapResponse] = useState<GenerateContentResponse | null>(null);
    const { addToast } = useToast();

    const handleFindStores = () => {
        setIsLoading(true);
        setMapResponse(null);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const response = await geminiService.findNearbyStores(position.coords.latitude, position.coords.longitude);
                    setMapResponse(response);
                } catch(e) {
                    addToast("Error al buscar tiendas.", 'error');
                } finally {
                    setIsLoading(false);
                }
            },
            (err) => {
                addToast("No se pudo obtener la ubicación. Por favor, habilite los permisos de geolocalización.", 'error');
                setIsLoading(false);
            }
        );
    };

     const groundingChunks: GroundingChunk[] = mapResponse?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    return (
        <footer className="bg-surface mt-12 py-8 border-t border-on-surface-variant/10">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="p-6 bg-background rounded-lg">
                    <h3 className="text-xl font-semibold mb-2 flex items-center text-on-surface"><Icon name="map" className="mr-2"/>Encuentra Tiendas Cercanas</h3>
                    <p className="text-on-surface-variant mb-4">Usa Gemini para encontrar tiendas de tecnología cerca de tu ubicación actual.</p>
                    {isLoading ? <LoadingSpinner message="Buscando tiendas..." /> :
                        <button onClick={handleFindStores} className="bg-secondary text-white px-4 py-2 rounded-md hover:bg-opacity-80 transition">
                            Buscar Tiendas
                        </button>
                    }
                    {mapResponse && (
                        <div className="mt-4 prose prose-invert max-w-none text-on-surface">
                            <p>{mapResponse.text}</p>
                            {groundingChunks.length > 0 && (
                                <div className="mt-4">
                                    <h4 className="font-semibold">Lugares recomendados:</h4>
                                    <ul className="list-none pl-0">
                                        {groundingChunks.map((chunk, index) => chunk.maps && (
                                            <li key={index} className="mb-2">
                                                <a href={chunk.maps.uri} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-bold">{chunk.maps.title}</a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <p className="text-center text-on-surface-variant mt-8">&copy; 2024 Evolución Tecnológica IA. Todos los derechos reservados.</p>
            </div>
        </footer>
    );
}

// --- Main App Component ---
type View = 'home' | 'product' | 'cart' | 'search' | 'admin' | 'wishlist' | 'checkout' | 'compare';

const ITEMS_PER_PAGE = 12;

const App: React.FC = () => {
    const [currentView, setCurrentView] = useState<View>('home');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [searchResults, setSearchResults] = useState<{ query: string, results: Product[] } | null>(null);
    const { cartItems, addToCart, removeFromCart, updateQuantity, cartTotal, cartCount, clearCart } = useCart();
    const { wishlistItems, toggleWishlist, removeFromWishlist, isInWishlist, wishlistCount } = useWishlist();
    const { compareItems, toggleCompare, isInCompare, compareCount, clearCompare, removeFromCompare } = useCompare();
    const [products, setProducts] = useState<Product[]>(initialProducts);
    const [isAdmin, setIsAdmin] = useState(false);
    const [sales, setSales] = useState<Sale[]>([]);
    const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([]);
    const [modalContent, setModalContent] = useState<{ title: string; message: string; } | null>(null);
    const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedCategory, setSelectedCategory] = useState<string>('Todas');

    // Theme State Logic
    const [theme, setTheme] = useState<'light' | 'dark'>(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light' || savedTheme === 'dark') {
            return savedTheme;
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    });

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = useCallback(() => {
        setTheme(prev => prev === 'dark' ? 'light' : 'dark');
    }, []);


    const [animatingProductInfo, setAnimatingProductInfo] = useState<{ imageUrl: string; startRect: DOMRect } | null>(null);
    const cartIconRef = useRef<HTMLButtonElement>(null);

    const handleSetLogo = useCallback((url: string) => {
        setLogoUrl(url);
        const favicon = document.getElementById('favicon');
        if (favicon) {
            favicon.setAttribute('href', url);
        }
        setIsLogoModalOpen(false);
    }, []);

    const handleAddToCartWithAnimation = useCallback((product: Product, imageElement: HTMLImageElement) => {
        addToCart(product, 1);
        const startRect = imageElement.getBoundingClientRect();
        setAnimatingProductInfo({ imageUrl: product.imageUrl, startRect });
    }, [addToCart]);
    
    const handleNavigate = useCallback((view: View, data?: any) => {
        setCurrentView(view);
        if (view === 'product') setSelectedProduct(data);
        if (view === 'search') setSearchResults(data);
        if (view === 'home') {
            setSelectedProduct(null);
            setSearchResults(null);
        }
        setCurrentPage(1); // Reset page on any navigation
        window.scrollTo(0, 0);
    }, []);

    const handleSearch = useCallback((query: string) => {
        const lowerCaseQuery = query.toLowerCase();
        const results = products.filter(p => p.name.toLowerCase().includes(lowerCaseQuery) || p.category.toLowerCase().includes(lowerCaseQuery));
        handleNavigate('search', { query, results });
    }, [handleNavigate, products]);

    const addSale = useCallback((sale: Sale) => {
        setSales(prev => [...prev, sale]);
    }, []);

    const handleBuyNow = useCallback((product: Product, quantity: number = 1) => {
        setCheckoutItems([{...product, quantity }]);
        handleNavigate('checkout');
    }, [handleNavigate]);

    const handleProceedToCheckout = useCallback(() => {
        if (cartItems.length > 0) {
            setCheckoutItems(cartItems);
            handleNavigate('checkout');
        }
    }, [cartItems, handleNavigate]);
    
    const handleConfirmPurchase = useCallback((itemsForSale: CartItem[], total: number) => {
        const newSale: Sale = {
            id: `VEN-${Date.now()}`,
            date: new Date().toISOString(),
            items: itemsForSale.map(item => {
                let itemPrice = item.price;
                 if(item.wholesalePrice && item.quantity >= item.wholesalePrice.quantity){
                    itemPrice = item.price * (1 - item.wholesalePrice.percentageDiscount / 100);
                 }
                return {
                    productId: item.id,
                    name: item.name,
                    quantity: item.quantity,
                    price: itemPrice
                }
            }),
            total: total,
        };
        addSale(newSale);

        const cartItemIds = new Set(cartItems.map(i => i.id));
        const checkoutItemIds = new Set(itemsForSale.map(i => i.id));
        // FIX: Add a type guard to ensure `id` is a number before passing it to `Set.has()`.
        // This prevents a TypeScript error where `id` could be inferred as `unknown` or `undefined`,
        // especially if product data comes from an unreliable source like AI parsing.
        const isFromCart = cartItemIds.size > 0 && cartItemIds.size === checkoutItemIds.size && [...cartItemIds].every(id => typeof id === 'number' && checkoutItemIds.has(id));

        if (isFromCart) {
            clearCart();
        }

        setCheckoutItems([]);
        handleNavigate('home');
        setModalContent({
            title: '¡Compra Exitosa!',
            message: 'Gracias por tu compra. Hemos recibido tu pedido y lo estamos procesando.'
        });

    }, [addSale, cartItems, clearCart, handleNavigate]);

    const handleCloseModal = () => {
        setModalContent(null);
    };

    // Calculate derived data for filtering
    const categories = useMemo(() => {
        const cats = new Set(products.map(p => p.category));
        return ['Todas', ...Array.from(cats)];
    }, [products]);

    const filteredProducts = useMemo(() => {
        return selectedCategory === 'Todas'
            ? products
            : products.filter(p => p.category === selectedCategory);
    }, [products, selectedCategory]);

    const renderView = () => {
        switch (currentView) {
            case 'product':
                if (selectedProduct) {
                    return <ProductDetail 
                        product={selectedProduct} 
                        allProducts={products}
                        onAddToCart={addToCart} 
                        onBack={() => handleNavigate('home')} 
                        onViewProduct={(p) => handleNavigate('product', p)}
                        isAdmin={isAdmin} 
                        toggleWishlist={toggleWishlist} 
                        isInWishlist={isInWishlist} 
                        onBuyNow={handleBuyNow} />;
                }
                return null;
            case 'cart':
                return <CartView cartItems={cartItems} onUpdateQuantity={updateQuantity} onRemove={removeFromCart} onBack={() => handleNavigate('home')} total={cartTotal} onCheckout={handleProceedToCheckout} />;
            case 'wishlist':
                return <WishlistView wishlistItems={wishlistItems} onRemoveFromWishlist={removeFromWishlist} onAddToCart={addToCart} onViewProduct={(p) => handleNavigate('product', p)} onBack={() => handleNavigate('home')} />;
            case 'search':
                 if(searchResults){
                    return <SearchResults 
                        query={searchResults.query} 
                        results={searchResults.results} 
                        onBack={() => handleNavigate('home')} 
                        onViewProduct={(p) => handleNavigate('product', p)} 
                        toggleWishlist={toggleWishlist} 
                        isInWishlist={isInWishlist} 
                        toggleCompare={toggleCompare} 
                        isInCompare={isInCompare}
                        onAddToCart={handleAddToCartWithAnimation} 
                        onBuyNow={handleBuyNow} />;
                 }
                 return null;
            case 'admin':
                return <AdminDashboard products={products} setProducts={setProducts} sales={sales} addSale={addSale} />;
            case 'checkout':
                return <CheckoutView items={checkoutItems} onConfirmPurchase={handleConfirmPurchase} onBack={() => handleNavigate(cartItems.length > 0 ? 'cart' : 'home')} />;
            case 'compare':
                 return <CompareView 
                            items={compareItems} 
                            onBack={() => handleNavigate('home')} 
                            onRemoveFromCompare={removeFromCompare} 
                            onViewProduct={(p) => handleNavigate('product', p)} />;
            case 'home':
            default:
                const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
                const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
                const paginatedProducts = filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);

                return (
                    <>
                        <FeaturedProducts 
                            products={products}
                            onViewProduct={(p) => handleNavigate('product', p)}
                        />
                        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
                            <div className="border-t border-on-surface-variant/20 pt-8 mt-8">
                                <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                                    <h2 className="text-3xl font-bold text-on-surface">Catálogo Completo</h2>
                                    <div className="relative">
                                        <select 
                                            value={selectedCategory} 
                                            onChange={(e) => {
                                                setSelectedCategory(e.target.value);
                                                setCurrentPage(1);
                                            }}
                                            className="appearance-none bg-surface border border-on-surface-variant/20 text-on-surface py-2 pl-4 pr-10 rounded-md focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer hover:border-primary transition-colors"
                                        >
                                            {categories.map(cat => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-on-surface-variant">
                                            <Icon name="chevron-right" className="h-4 w-4 rotate-90" />
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                    {paginatedProducts.map(product => (
                                        <ProductCard 
                                            key={product.id} 
                                            product={product} 
                                            onViewProduct={(p) => handleNavigate('product', p)} 
                                            toggleWishlist={toggleWishlist} 
                                            isInWishlist={isInWishlist} 
                                            toggleCompare={toggleCompare}
                                            isInCompare={isInCompare}
                                            onAddToCart={handleAddToCartWithAnimation} 
                                            onBuyNow={handleBuyNow} />
                                    ))}
                                </div>
                                <Pagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={(page) => {
                                        setCurrentPage(page);
                                        window.scrollTo(0, 0);
                                    }}
                                />
                            </div>
                        </div>
                    </>
                );
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-background text-on-surface transition-colors duration-300">
            <Header 
                onNavigate={handleNavigate} 
                cartCount={cartCount} 
                wishlistCount={wishlistCount} 
                onSearch={handleSearch} 
                isAdmin={isAdmin} 
                onToggleAdmin={() => setIsAdmin(p => !p)} 
                cartIconRef={cartIconRef}
                logoUrl={logoUrl}
                onGenerateLogoClick={() => setIsLogoModalOpen(true)}
                theme={theme}
                onToggleTheme={toggleTheme}
             />
            <main className="flex-grow pb-24">
                <div key={currentView} className="view-animate min-h-full">
                    {renderView()}
                </div>
            </main>
            {compareCount > 0 && (
                <CompareBar 
                    items={compareItems}
                    onClear={clearCompare}
                    onCompare={() => handleNavigate('compare')}
                    onRemove={removeFromCompare}
                />
            )}
            <Footer />
            <ChatBot />
            {animatingProductInfo && (
                <FlyingImage
                    animator={animatingProductInfo}
                    cartIconRef={cartIconRef}
                    onAnimationEnd={() => setAnimatingProductInfo(null)}
                />
            )}
            <Modal
                isOpen={!!modalContent}
                onClose={handleCloseModal}
                title={modalContent?.title || ''}
            >
                <p>{modalContent?.message}</p>
                <button onClick={handleCloseModal} className="mt-6 w-full bg-primary text-white py-2 rounded-md hover:bg-primary-dark transition">
                    Entendido
                </button>
            </Modal>
             <Modal
                isOpen={isLogoModalOpen}
                onClose={() => setIsLogoModalOpen(false)}
                title="Gestionar Logo de la Tienda"
            >
                <LogoGenerator
                    onSetLogo={handleSetLogo}
                    onClose={() => setIsLogoModalOpen(false)}
                />
            </Modal>
        </div>
    );
};

export default App;
