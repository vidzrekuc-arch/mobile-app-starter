import { z } from "zod/v4";

const ts = z.string();

export const Product = z.object({
  id: z.uuid(),
  name: z.string(),
  brand: z.string(),
  model: z.string(),
  categoryId: z.uuid(),
  sellingPrice: z.number(),
  wholesalePrice: z.number().nullable(),
  quantity: z.number(),
  minStock: z.number(),
  trackSerial: z.boolean(),
  imageUrl: z.string().nullable(),
  barcode: z.string().nullable(),
  sku: z.string(),
  storage: z.string(),
  colour: z.string(),
  ram: z.string(),
  condition: z.string(),
  warrantyDays: z.number(),
});

export const AdminProduct = Product.extend({
  purchasePrice: z.number(),
  description: z.string(),
  supplierId: z.uuid().nullable(),
  status: z.string(),
  createdAt: ts,
});

export const ProductInput = z.object({
  name: z.string().trim().min(1).max(120),
  brand: z.string().trim().max(60).default(""),
  model: z.string().trim().max(60).default(""),
  categoryId: z.uuid(),
  description: z.string().trim().max(1000).default(""),
  purchasePrice: z.number().min(0).default(0),
  sellingPrice: z.number().min(0),
  wholesalePrice: z.number().min(0).nullable().default(null),
  barcode: z.string().trim().max(64).nullable().default(null),
  sku: z.string().trim().max(40).optional(),
  minStock: z.number().int().min(0).default(1),
  supplierId: z.uuid().nullable().default(null),
  status: z.enum(["active", "inactive"]).default("active"),
  warrantyDays: z.number().int().min(0).default(0),
  storage: z.string().trim().max(30).default(""),
  colour: z.string().trim().max(30).default(""),
  ram: z.string().trim().max(30).default(""),
  condition: z.enum(["new", "used", "refurbished"]).default("new"),
  trackSerial: z.boolean().default(false),
});

export const SellableUnit = z.object({
  id: z.uuid(),
  imei1: z.string().nullable(),
  imei2: z.string().nullable(),
  serialNumber: z.string().nullable(),
  colour: z.string(),
  storage: z.string(),
  sellingPrice: z.number(),
  warrantyDays: z.number(),
  status: z.string().optional(),
});

export const AdminUnit = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  productName: z.string(),
  imei1: z.string().nullable(),
  imei2: z.string().nullable(),
  serialNumber: z.string().nullable(),
  colour: z.string(),
  storage: z.string(),
  purchasePrice: z.number(),
  sellingPrice: z.number().nullable(),
  warrantyDays: z.number(),
  status: z.string(),
  receivedAt: ts,
  soldAt: ts.nullable(),
  saleId: z.uuid().nullable(),
});

export const Movement = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  productName: z.string(),
  type: z.string(),
  quantity: z.number(),
  balanceAfter: z.number(),
  reason: z.string(),
  userName: z.string(),
  createdAt: ts,
});

export const SaleSummary = z.object({
  id: z.uuid(),
  receiptNo: z.string(),
  createdAt: ts,
  status: z.string(),
  total: z.number(),
  amountPaid: z.number(),
  balance: z.number(),
  customerName: z.string().nullable(),
  employeeName: z.string(),
});

export const SaleDetail = z.object({
  id: z.uuid(),
  receiptNo: z.string(),
  createdAt: ts,
  status: z.string(),
  subtotal: z.number(),
  discount: z.number(),
  tax: z.number(),
  total: z.number(),
  amountPaid: z.number(),
  balance: z.number(),
  refundedTotal: z.number(),
  cancelReason: z.string().nullable(),
  employeeName: z.string().nullable(),
  profit: z.number().nullable(),
  customer: z.object({ id: z.uuid(), fullName: z.string(), phone: z.string() }).nullable(),
  items: z.array(
    z.object({
      id: z.uuid(),
      productId: z.uuid(),
      unitId: z.uuid().nullable(),
      productName: z.string(),
      imei: z.string().nullable(),
      quantity: z.number(),
      unitPrice: z.number(),
      discount: z.number(),
      lineTotal: z.number(),
      warrantyDays: z.number(),
      returnedQty: z.number(),
      pendingReturnQty: z.number(),
    }),
  ),
  payments: z.array(
    z.object({
      id: z.uuid(),
      method: z.string(),
      amount: z.number(),
      reference: z.string(),
      createdAt: ts,
      receivedBy: z.string().nullable(),
    }),
  ),
  shop: z.object({
    shopName: z.string(),
    phone: z.string(),
    email: z.string(),
    address: z.string(),
    receiptFooter: z.string(),
    returnPolicy: z.string(),
    taxName: z.string(),
    taxRate: z.number(),
  }),
});

export const PaymentMethod = z.enum(["cash", "mtn_momo", "telecel_cash", "at_money", "bank_transfer", "card"]);

export const Customer = z.object({
  id: z.uuid(),
  fullName: z.string(),
  phone: z.string(),
  email: z.string(),
  address: z.string(),
  createdAt: ts,
  totalSpent: z.number().nullable(),
  balance: z.number(),
  purchases: z.number(),
});

export const Supplier = z.object({
  id: z.uuid(),
  name: z.string(),
  contactPerson: z.string(),
  phone: z.string(),
  email: z.string(),
  address: z.string(),
  purchasesTotal: z.number(),
  balance: z.number(),
  products: z.number(),
});

export const SupplierInput = z.object({
  name: z.string().trim().min(1).max(120),
  contactPerson: z.string().trim().max(120).default(""),
  phone: z.string().trim().max(30).default(""),
  email: z.string().trim().max(120).default(""),
  address: z.string().trim().max(300).default(""),
});

export const Settings = z.object({
  shopName: z.string(),
  phone: z.string(),
  email: z.string(),
  address: z.string(),
  receiptPrefix: z.string(),
  receiptFooter: z.string(),
  returnPolicy: z.string(),
  taxEnabled: z.boolean(),
  taxName: z.string(),
  taxRate: z.number(),
  allowCreditSales: z.boolean(),
  sessionHours: z.number(),
});

export const Employee = z.object({
  id: z.uuid(),
  fullName: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  active: z.boolean(),
  canProcessReturns: z.boolean(),
  canGiveDiscounts: z.boolean(),
  role: z.string(),
  createdAt: ts,
});

export const Ok = z.object({ ok: z.boolean() });
