-- Seed data for public.products
-- Paste into Supabase SQL Editor after running supabase/schema.sql

insert into public.products (name, category, price, image_url)
values
  -- Coffee
  ('Espresso', 'Coffee', 2.50, null),
  ('Americano', 'Coffee', 3.25, null),
  ('Cappuccino', 'Coffee', 4.25, null),
  ('Latte', 'Coffee', 4.50, null),
  ('Mocha', 'Coffee', 4.75, null),
  ('Iced Coffee', 'Coffee', 3.75, null),

  -- Sandwiches
  ('Turkey Club', 'Sandwiches', 7.95, null),
  ('Chicken Pesto', 'Sandwiches', 8.50, null),
  ('Ham & Cheese', 'Sandwiches', 7.25, null),
  ('Veggie Delight', 'Sandwiches', 6.95, null),

  -- Crackers
  ('Sea Salt Crackers', 'Crackers', 1.75, null),
  ('Cheddar Crackers', 'Crackers', 1.95, null),
  ('Herb Crackers', 'Crackers', 1.85, null),

  -- Soft Drinks
  ('Cola', 'Soft Drinks', 1.99, null),
  ('Lemon-Lime Soda', 'Soft Drinks', 1.99, null),
  ('Orange Soda', 'Soft Drinks', 1.99, null),
  ('Sparkling Water', 'Soft Drinks', 1.50, null),

  -- Combo Menus
  ('Coffee + Crackers Combo', 'Combo Menus', 5.49, null),
  ('Sandwich + Soft Drink Combo', 'Combo Menus', 9.49, null),
  ('Latte + Sandwich Combo', 'Combo Menus', 12.25, null)
on conflict (name, category) do update
set
  price = excluded.price,
  image_url = excluded.image_url;

