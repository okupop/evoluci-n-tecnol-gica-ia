
import { useState, useCallback } from 'react';
import { Product } from '../types';
import { useToast } from '../components/Toast';

const MAX_COMPARE_ITEMS = 4;

export const useCompare = () => {
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const { addToast } = useToast();

  const isInCompare = useCallback((productId: number) => {
    return compareItems.some(item => item.id === productId);
  }, [compareItems]);

  const addToCompare = useCallback((product: Product) => {
    if (isInCompare(product.id)) return;

    if (compareItems.length >= MAX_COMPARE_ITEMS) {
      addToast(`Puedes comparar un máximo de ${MAX_COMPARE_ITEMS} productos.`, 'info');
      return;
    }
    
    setCompareItems(prevItems => [...prevItems, product]);
    addToast(`${product.name} añadido a la comparación.`, 'success');
  }, [compareItems.length, isInCompare, addToast]);

  const removeFromCompare = useCallback((productId: number) => {
    setCompareItems(prevItems => {
        const newItems = prevItems.filter(item => item.id !== productId);
        if (newItems.length > 0) {
            const removedItem = prevItems.find(p => p.id === productId);
            if(removedItem) addToast(`${removedItem.name} quitado de la comparación.`, 'info');
        }
        return newItems;
    });
  }, []);
  
  const toggleCompare = useCallback((product: Product) => {
      if (isInCompare(product.id)) {
          removeFromCompare(product.id);
      } else {
          addToCompare(product);
      }
  }, [isInCompare, addToCompare, removeFromCompare]);

  const clearCompare = useCallback(() => {
    setCompareItems([]);
  }, []);

  const compareCount = compareItems.length;

  return { compareItems, toggleCompare, removeFromCompare, isInCompare, clearCompare, compareCount };
};
