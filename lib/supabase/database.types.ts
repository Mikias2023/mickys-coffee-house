export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      products: {
        Row: {
          id: number;
          name: string;
          category:
            | "Coffee"
            | "Sandwiches"
            | "Crackers"
            | "Soft Drinks"
            | "Combo Menus";
          price: number;
          image_url: string | null;
        };
        Insert: {
          id?: number;
          name: string;
          category:
            | "Coffee"
            | "Sandwiches"
            | "Crackers"
            | "Soft Drinks"
            | "Combo Menus";
          price: number;
          image_url?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
        Relationships: [];
      };
      orders: {
        Row: {
          id: number;
          items: Json;
          total_price: number;
          order_type: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          items: Json;
          total_price: number;
          order_type: string;
          status?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["orders"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

