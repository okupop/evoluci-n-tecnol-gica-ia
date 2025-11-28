import React from 'react';
import { Product } from '../types';
import { Icon } from './Icon';

interface CompareViewProps {
    items: Product[];
    onBack: () => void;
    onRemoveFromCompare: (productId: number) => void;
    onViewProduct: (product: Product) => void;
}

export const CompareView: React.FC<CompareViewProps> = ({ items, onBack, onRemoveFromCompare, onViewProduct }) => {
    if (items.length === 0) {
        return (
            <div className="container mx-auto p-4 md:p-8 text-center">
                 <button onClick={onBack} className="mb-4 text-primary hover:underline">&larr; Volver a la tienda</button>
                <h1 className="text-3xl font-bold mb-6">Comparar Productos</h1>
                <p>No has seleccionado productos para comparar.</p>
            </div>
        )
    }

    // Fix: Replaced array processing logic to robustly collect unique spec keys.
    // The previous method had type inference issues, resulting in an `unknown[]` type.
    // This `reduce` approach is type-safe and correctly produces a `string[]`.
    const allSpecKeys: string[] = [...items.reduce((keys, item) => {
        Object.keys(item.specs).forEach(key => keys.add(key));
        return keys;
    }, new Set<string>())];

    return (
        <div className="container mx-auto p-4 md:p-8">
            <button onClick={onBack} className="mb-4 text-primary hover:underline">&larr; Volver a la tienda</button>
            <h1 className="text-3xl font-bold mb-6">Comparar Productos</h1>
            <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[800px]">
                    <thead>
                        <tr className="bg-surface">
                            <th className="p-3 font-semibold text-left border-b-2 border-primary/20 w-[150px]">Característica</th>
                            {items.map(item => (
                                <th key={item.id} className="p-3 border-b-2 border-primary/20 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <img src={item.imageUrl} alt={item.name} className="w-24 h-24 object-cover rounded-md cursor-pointer" onClick={() => onViewProduct(item)} />
                                        <p className="font-semibold text-primary cursor-pointer hover:underline" onClick={() => onViewProduct(item)}>{item.name}</p>
                                        <button onClick={() => onRemoveFromCompare(item.id)} className="text-red-500 hover:text-red-400 text-xs">
                                            Quitar
                                        </button>
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-b border-on-surface-variant/10">
                            <td className="p-3 font-semibold">Precio</td>
                            {items.map(item => <td key={item.id} className="p-3 text-center text-lg font-bold text-primary">${item.price.toFixed(2)}</td>)}
                        </tr>
                        <tr className="border-b border-on-surface-variant/10">
                            <td className="p-3 font-semibold">Categoría</td>
                            {items.map(item => <td key={item.id} className="p-3 text-center text-on-surface-variant">{item.category}</td>)}
                        </tr>
                        {allSpecKeys.map(key => (
                            <tr key={key} className="border-b border-on-surface-variant/10 even:bg-surface/50">
                                <td className="p-3 font-semibold">{key}</td>
                                {items.map(item => (
                                    <td key={item.id} className="p-3 text-center">{item.specs[key] || '-'}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
