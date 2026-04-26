export const CATEGORIES = [
  "Coffee",
  "Sandwiches",
  "Crackers",
  "Soft Drinks",
  "Combo Menus",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Product = {
  id: number;
  name: string;
  category: Category;
  price: number;
  image_url: string | null;
};

export type Customizations = {
  // For Black Coffee
  extraSugar?: boolean;
  extraScent?: boolean;
  // For Sandwiches
  ketchup?: boolean;
  mayonnaise?: boolean;
  mustard?: boolean;
};

export type CartItem = {
  product: Product;
  qty: number;
  customizations?: Customizations;
};

export type OrderItemPayload = {
  product_id: number;
  name: string;
  unit_price: number;
  qty: number;
  line_total: number;
  customizations?: Customizations;
};

