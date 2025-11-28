
import React from 'react';
import { Product } from '../types';
import { Icon } from './Icon';

interface WishlistViewProps {
    wishlistItems: Product[];
    onRemoveFromWishlist: (productId: number) => void;
    onAddToCart: (product: Product, quantity: number) => void;
    onViewProduct: (product: Product) => void;
    onBack: () => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({ wishlistItems, onRemoveFromWishlist, onAddToCart, onViewProduct, onBack }) => {

    const handleMoveToCart = (product: Product) => {
        onAddToCart(product, 1);
        onRemoveFromWishlist(product.id);
    };

    return (
        <div className="container mx-auto p-4 md:p-8">
            <button onClick={onBack} className="mb-4 text-primary hover:underline">&larr; Volver a la tienda</button>
            <h1 className="text-3xl font-bold mb-6">Mi Lista de Deseos</h1>
            {wishlistItems.length === 0 ? (
                <div className="text-center py-12 bg-surface rounded-lg">
                    <p className="text-lg text-on-surface-variant">Tu lista de deseos está vacía.</p>
                    <button onClick={onBack} className="mt-4 bg-primary text-white py-2 px-6 rounded-md hover:bg-primary-dark transition-colors">
                        Explorar productos
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {wishlistItems.map(item => (
                        <div key={item.id} className="bg-surface p-4 rounded-lg flex flex-col sm:flex-row items-center justify-between shadow transition-shadow hover:shadow-lg gap-4">
                            <div className="flex items-center space-x-4 cursor-pointer w-full" onClick={() => onViewProduct(item)}>
                                <img src={item.imageUrl} alt={item.name} className="w-24 h-24 object-cover rounded flex-shrink-0" />
                                <div className="flex-grow">
                                    <p className="font-semibold text-lg hover:text-primary">{item.name}</p>
                                    <p className="text-on-surface-variant">{item.category}</p>
                                    <p className="text-xl font-bold text-primary mt-1">${item.price.toFixed(2)}</p>
                                </div>
                            </div>
                            <div className="flex flex-shrink-0 flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleMoveToCart(item); }} 
                                    className="w-full sm:w-auto bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-dark transition-colors flex items-center justify-center text-sm"
                                >
                                    <Icon name="cart" className="w-4 h-4 mr-2" />
                                    Mover al Carrito
                                </button>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); onRemoveFromWishlist(item.id); }} 
                                    className="text-red-500 hover:text-red-400"
                                    aria-label="Eliminar de la lista de deseos"
                                >
                                    <Icon name="close" className="w-6 h-6" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
