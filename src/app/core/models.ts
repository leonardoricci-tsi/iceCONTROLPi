export type OrderStatus = 'DRAFT' | 'OPEN' | 'PAID' | 'CANCELLED';

export type PaymentMethod = 'CASH' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'PIX' | 'BANK_SLIP';

export interface ProductCategory {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
  products?: Product[];
}

export interface Supplier {
  id: string;
  name: string;
  cnpj: string;
  phone?: string | null;
  email?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  sku?: string | null;
  price: number;
  cost: number;
  unit?: string | null;
  minStock: number;
  currentQty: number;
  isActive: boolean;
  categoryId: string;
  supplierId?: string | null;
  imageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
  category?: ProductCategory;
  supplier?: Supplier | null;
}

export interface Customer {
  id: string;
  name: string;
  document: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipcode?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  qty: number;
  price: number;
  total: number;
  product?: Product;
}

export interface Order {
  id: string;
  number: number;
  customerId: string;
  status: OrderStatus;
  total: number;
  paymentMethod: PaymentMethod;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: Customer;
  items: OrderItem[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'SELLER';
  createdAt: string;
  updatedAt: string;
}
