
import React from 'react';
import { Product } from '../types';

interface FeaturedProductCardProps {
    product: Product;
    onViewProduct: (product: Product) => void;
}

const FeaturedProductCard: React.FC<FeaturedProductCardProps> = ({ product, onViewProduct }) => (
    <div
        onClick={() => onViewProduct(product)}
        className="group relative flex-shrink-0 w-64 cursor-pointer bg-surface rounded-lg shadow-lg overflow-hidden transform transition-transform duration-300 hover:scale-105 hover:shadow-primary/30"
    >
        <img src={product.imageUrl} alt={product.name} className="w-full h-40 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
        <div className="absolute bottom-0 left-0 p-4">
            <h3 className="text-white font-semibold text-lg truncate group-hover:text-primary transition-colors">{product.name}</h3>
            <p className="text-primary font-bold text-xl mt-1">${product.price.toFixed(2)}</p>
        </div>
    </div>
);


interface FeaturedProductsProps {
    products: Product[];
    onViewProduct: (product: Product) => void;
}

export const FeaturedProducts: React.FC<FeaturedProductsProps> = ({ products, onViewProduct }) => {
    // Selecciona los primeros 4 productos como destacados, o menos si no están disponibles.
    const featuredProducts = products.slice(0, 4);

    if (featuredProducts.length === 0) {
        return null; // No renderizar si no hay productos para destacar
    }

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-3xl font-bold mb-6 text-on-surface">Productos Destacados</h2>
            <div className="flex space-x-6 overflow-x-auto pb-4 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 scrollbar-thin scrollbar-thumb-primary/50 scrollbar-track-surface">
                {featuredProducts.map(product => (
                    <FeaturedProductCard key={product.id} product={product} onViewProduct={onViewProduct} />
                ))}
            </div>
             <style>{`
                /* Estilos simples de la barra de desplazamiento para navegadores WebKit */
                .scrollbar-thin::-webkit-scrollbar {
                    height: 8px;
                }
                .scrollbar-thin::-webkit-scrollbar-track {
                    background: #1E1E1E; /* surface */
                    border-radius: 10px;
                }
                .scrollbar-thin::-webkit-scrollbar-thumb {
                    background-color: rgba(13, 110, 253, 0.5); /* primary/50 */
                    border-radius: 10px;
                    border: 2px solid #1E1E1E; /* surface */
                }
                .scrollbar-thin::-webkit-scrollbar-thumb:hover {
                    background-color: rgba(13, 110, 253, 0.8); /* primary */
                }
            `}</style>
        </div>
    );
};
