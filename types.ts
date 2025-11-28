
export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  wholesalePrice?: {
    quantity: number;
    percentageDiscount: number;
  };
  imageUrl: string;
  description: string;
  specs: Record<string, string>;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
        reviewSnippets: {
            uri: string;
            text: string;
        }[]
    }[]
  };
}

// --- Nuevos Tipos para Ventas ---
export interface SaleItem {
  productId: number;
  name: string;
  quantity: number;
  price: number; // Precio al momento de la venta
}

export interface Sale {
  id: string;
  date: string;
  items: SaleItem[];
  total: number;
}