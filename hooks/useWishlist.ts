
import { useState, useCallback } from 'react';
import { Product } from '../types';

export const useWishlist = () => {
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);

  const isInWishlist = useCallback((productId: number) => {
    return wishlistItems.some(item => item.id === productId);
  }, [wishlistItems]);

  const addToWishlist = useCallback((product: Product) => {
    setWishlistItems(prevItems => {
        if (prevItems.some(item => item.id === product.id)) {
            return prevItems;
        }
        return [...prevItems, product];
    });
  }, []);

  const removeFromWishlist = useCallback((productId: number) => {
    setWishlistItems(prevItems => prevItems.filter(item => item.id !== productId));
  }, []);
  
  const toggleWishlist = useCallback((product: Product) => {
      if (isInWishlist(product.id)) {
          removeFromWishlist(product.id);
      } else {
          addToWishlist(product);
      }
  }, [isInWishlist, addToWishlist, removeFromWishlist]);

  const wishlistCount = wishlistItems.length;

  return { wishlistItems, toggleWishlist, removeFromWishlist, isInWishlist, wishlistCount };
};
