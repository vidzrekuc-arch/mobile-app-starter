// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AddPaymentInput {
  id: string;
  method: "cash" | "mtn_momo" | "telecel_cash" | "at_money" | "bank_transfer" | "card";
  amount: number;
  reference?: string;
}
export interface AddPaymentOutput {
  id: string;
  receiptNo: string;
  createdAt: string;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  balance: number;
  refundedTotal: number;
  cancelReason: string | null;
  employeeName: string | null;
  profit: number | null;
  customer: {
    id: string;
    fullName: string;
    phone: string;
  } | null;
  items: {
    id: string;
    productId: string;
    unitId: string | null;
    productName: string;
    imei: string | null;
    quantity: number;
    unitPrice: number;
    discount: number;
    lineTotal: number;
    warrantyDays: number;
    returnedQty: number;
    pendingReturnQty: number;
  }[];
  payments: {
    id: string;
    method: string;
    amount: number;
    reference: string;
    createdAt: string;
    receivedBy: string | null;
  }[];
  shop: {
    shopName: string;
    phone: string;
    email: string;
    address: string;
    receiptFooter: string;
    returnPolicy: string;
    taxName: string;
    taxRate: number;
  };
}
export function addPayment(input: AddPaymentInput): Promise<AddPaymentOutput> {
  const { id, ...rest } = input;
  return api.post<AddPaymentOutput>(`/api/public/sales/${encodeURIComponent(String(id))}`, rest);
}

export interface AdjustStockInput {
  productId: string;
  change: number;
  type: "adjustment" | "damaged" | "supplier_return";
  reason: string;
}
export interface AdjustStockOutput {
  quantity: number;
}
export function adjustStock(input: AdjustStockInput): Promise<AdjustStockOutput> {
  return api.post<AdjustStockOutput>(`/api/public/stock`, input);
}

export interface CancelSaleInput {
  id: string;
  reason: string;
}
export interface CancelSaleOutput {
  id: string;
  receiptNo: string;
  createdAt: string;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  balance: number;
  refundedTotal: number;
  cancelReason: string | null;
  employeeName: string | null;
  profit: number | null;
  customer: {
    id: string;
    fullName: string;
    phone: string;
  } | null;
  items: {
    id: string;
    productId: string;
    unitId: string | null;
    productName: string;
    imei: string | null;
    quantity: number;
    unitPrice: number;
    discount: number;
    lineTotal: number;
    warrantyDays: number;
    returnedQty: number;
    pendingReturnQty: number;
  }[];
  payments: {
    id: string;
    method: string;
    amount: number;
    reference: string;
    createdAt: string;
    receivedBy: string | null;
  }[];
  shop: {
    shopName: string;
    phone: string;
    email: string;
    address: string;
    receiptFooter: string;
    returnPolicy: string;
    taxName: string;
    taxRate: number;
  };
}
export function cancelSale(input: CancelSaleInput): Promise<CancelSaleOutput> {
  const { id, ...rest } = input;
  return api.delete<CancelSaleOutput>(`/api/public/sales/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface CreateCategoryInput {
  name: string;
}
export interface CreateCategoryOutput {
  id: string;
  name: string;
}
export function createCategory(input: CreateCategoryInput): Promise<CreateCategoryOutput> {
  return api.post<CreateCategoryOutput>(`/api/public/categories`, input);
}

export interface CreateCustomerInput {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
}
export interface CreateCustomerOutput {
  id: string;
  fullName: string;
  phone: string;
}
export function createCustomer(input: CreateCustomerInput): Promise<CreateCustomerOutput> {
  return api.post<CreateCustomerOutput>(`/api/public/customers`, input);
}

export interface CreateEmployeeInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  canProcessReturns?: boolean;
  canGiveDiscounts?: boolean;
}
export interface CreateEmployeeOutput {
  id: string;
}
export function createEmployee(input: CreateEmployeeInput): Promise<CreateEmployeeOutput> {
  return api.post<CreateEmployeeOutput>(`/api/public/employees`, input);
}

export interface CreateExpenseInput {
  title: string;
  category: "rent" | "electricity" | "internet" | "transport" | "salaries" | "repairs" | "packaging" | "other";
  amount: number;
  expenseDate: string;
  description?: string;
  paymentMethod?: "cash" | "mtn_momo" | "telecel_cash" | "at_money" | "bank_transfer" | "card";
}
export interface CreateExpenseOutput {
  id: string;
}
export function createExpense(input: CreateExpenseInput): Promise<CreateExpenseOutput> {
  return api.post<CreateExpenseOutput>(`/api/public/expenses`, input);
}

export interface CreateProductInput {
  name: string;
  brand?: string;
  model?: string;
  categoryId: string;
  description?: string;
  purchasePrice?: number;
  sellingPrice: number;
  wholesalePrice?: number | null;
  barcode?: string | null;
  sku?: string;
  minStock?: number;
  supplierId?: string | null;
  status?: "active" | "inactive";
  warrantyDays?: number;
  storage?: string;
  colour?: string;
  ram?: string;
  condition?: "new" | "used" | "refurbished";
  trackSerial?: boolean;
}
export interface CreateProductOutput {
  id: string;
  name: string;
  brand: string;
  model: string;
  categoryId: string;
  sellingPrice: number;
  wholesalePrice: number | null;
  quantity: number;
  minStock: number;
  trackSerial: boolean;
  imageUrl: string | null;
  barcode: string | null;
  sku: string;
  storage: string;
  colour: string;
  ram: string;
  condition: string;
  warrantyDays: number;
  purchasePrice: number;
  description: string;
  supplierId: string | null;
  status: string;
  createdAt: string;
}
export function createProduct(input: CreateProductInput): Promise<CreateProductOutput> {
  return api.post<CreateProductOutput>(`/api/public/products`, input);
}

export interface CreateSaleInput {
  clientRef: string;
  customerId?: string | null;
  customer?: {
    fullName: string;
    phone: string;
  };
  discount?: number;
  /**
   * @minItems 1
   * @maxItems 200
   */
  items: {
    productId: string;
    unitId?: string | null;
    quantity?: number;
    unitPrice?: number;
    discount?: number;
  }[];
  /**
   * @maxItems 6
   */
  payments: {
    method: "cash" | "mtn_momo" | "telecel_cash" | "at_money" | "bank_transfer" | "card";
    amount: number;
    reference?: string;
  }[];
}
export interface CreateSaleOutput {
  id: string;
  receiptNo: string;
  createdAt: string;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  balance: number;
  refundedTotal: number;
  cancelReason: string | null;
  employeeName: string | null;
  profit: number | null;
  customer: {
    id: string;
    fullName: string;
    phone: string;
  } | null;
  items: {
    id: string;
    productId: string;
    unitId: string | null;
    productName: string;
    imei: string | null;
    quantity: number;
    unitPrice: number;
    discount: number;
    lineTotal: number;
    warrantyDays: number;
    returnedQty: number;
    pendingReturnQty: number;
  }[];
  payments: {
    id: string;
    method: string;
    amount: number;
    reference: string;
    createdAt: string;
    receivedBy: string | null;
  }[];
  shop: {
    shopName: string;
    phone: string;
    email: string;
    address: string;
    receiptFooter: string;
    returnPolicy: string;
    taxName: string;
    taxRate: number;
  };
}
export function createSale(input: CreateSaleInput): Promise<CreateSaleOutput> {
  return api.post<CreateSaleOutput>(`/api/public/sales`, input);
}

export interface CreateSupplierInput {
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
}
export interface CreateSupplierOutput {
  id: string;
  name: string;
}
export function createSupplier(input: CreateSupplierInput): Promise<CreateSupplierOutput> {
  return api.post<CreateSupplierOutput>(`/api/public/suppliers`, input);
}

export interface DecideRefundInput {
  id: string;
  approve: boolean;
  note?: string;
}
export interface DecideRefundOutput {
  ok: boolean;
}
export function decideRefund(input: DecideRefundInput): Promise<DecideRefundOutput> {
  const { id, ...rest } = input;
  return api.patch<DecideRefundOutput>(`/api/public/refunds/${encodeURIComponent(String(id))}`, rest);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface DeleteExpenseInput {
  id: string;
}
export interface DeleteExpenseOutput {
  ok: boolean;
}
export function deleteExpense(input: DeleteExpenseInput): Promise<DeleteExpenseOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteExpenseOutput>(`/api/public/expenses/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteProductInput {
  id: string;
}
export interface DeleteProductOutput {
  deleted: boolean;
  deactivated: boolean;
}
export function deleteProduct(input: DeleteProductInput): Promise<DeleteProductOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteProductOutput>(`/api/public/products/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteSupplierInput {
  id: string;
}
export interface DeleteSupplierOutput {
  ok: boolean;
}
export function deleteSupplier(input: DeleteSupplierInput): Promise<DeleteSupplierOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteSupplierOutput>(`/api/public/suppliers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ExportRecordsInput {
  kind:
    | "products"
    | "imei"
    | "sales"
    | "sale_items"
    | "payments"
    | "customers"
    | "suppliers"
    | "expenses"
    | "stock_movements"
    | "refunds";
}
export interface ExportRecordsOutput {
  filename: string;
  csv: string;
  rows: number;
  complete: boolean;
}
export function exportRecords(input: ExportRecordsInput): Promise<ExportRecordsOutput> {
  return api.get<ExportRecordsOutput>(`/api/public/export` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface FindSaleByReceiptInput {
  receiptNo: string;
}
export interface FindSaleByReceiptOutput {
  sale: {
    id: string;
    receiptNo: string;
    createdAt: string;
    status: string;
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
    amountPaid: number;
    balance: number;
    refundedTotal: number;
    cancelReason: string | null;
    employeeName: string | null;
    profit: number | null;
    customer: {
      id: string;
      fullName: string;
      phone: string;
    } | null;
    items: {
      id: string;
      productId: string;
      unitId: string | null;
      productName: string;
      imei: string | null;
      quantity: number;
      unitPrice: number;
      discount: number;
      lineTotal: number;
      warrantyDays: number;
      returnedQty: number;
      pendingReturnQty: number;
    }[];
    payments: {
      id: string;
      method: string;
      amount: number;
      reference: string;
      createdAt: string;
      receivedBy: string | null;
    }[];
    shop: {
      shopName: string;
      phone: string;
      email: string;
      address: string;
      receiptFooter: string;
      returnPolicy: string;
      taxName: string;
      taxRate: number;
    };
  } | null;
}
export function findSaleByReceipt(input: FindSaleByReceiptInput): Promise<FindSaleByReceiptOutput> {
  return api.get<FindSaleByReceiptOutput>(`/api/public/sales/find` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetCustomerInput {
  id: string;
}
export interface GetCustomerOutput {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  createdAt: string;
  sales: {
    id: string;
    receiptNo: string;
    createdAt: string;
    status: string;
    total: number;
    amountPaid: number;
    balance: number;
    customerName: string | null;
    employeeName: string;
  }[];
  purchases: {
    id: string;
    productName: string;
    imei: string | null;
    quantity: number;
    warrantyDays: number;
    soldAt: string;
    receiptNo: string;
  }[];
}
export function getCustomer(input: GetCustomerInput): Promise<GetCustomerOutput> {
  const { id, ...rest } = input;
  return api.get<GetCustomerOutput>(`/api/public/customers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetDashboardOutput {
  todaySales: number;
  todayCount: number;
  monthSales: number;
  monthCount: number;
  yearSales: number;
  products: number;
  unitsInStock: number;
  phonesInStock: number;
  accessoriesInStock: number;
  lowStock: number;
  outOfStock: number;
  stockCostValue: number;
  stockSellValue: number;
  outstandingBalances: number;
  pendingRefunds: number;
  awaitingInspection: number;
  unreadNotifications: number;
  lowStockItems: {
    id: string;
    name: string;
    quantity: number;
    minStock: number;
  }[];
}
export function getDashboard(): Promise<GetDashboardOutput> {
  return api.get<GetDashboardOutput>(`/api/public/dashboard`);
}

export interface GetEmployeeInput {
  id: string;
}
export interface GetEmployeeOutput {
  employee: {
    id: string;
    fullName: string;
    phone: string | null;
    email: string | null;
    active: boolean;
    canProcessReturns: boolean;
    canGiveDiscounts: boolean;
    role: string;
    createdAt: string;
  };
  salesCount: number;
  salesTotal: number;
  logins: {
    id: string;
    success: boolean;
    method: string;
    reason: string | null;
    createdAt: string;
  }[];
  activity: {
    id: string;
    action: string;
    entity: string;
    createdAt: string;
  }[];
}
export function getEmployee(input: GetEmployeeInput): Promise<GetEmployeeOutput> {
  const { id, ...rest } = input;
  return api.get<GetEmployeeOutput>(`/api/public/employees/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMeOutput {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  active: boolean;
  canProcessReturns: boolean;
  canGiveDiscounts: boolean;
  accessOk: boolean;
  accessExpiresAt: string | null;
  shop: {
    shopName: string;
    taxEnabled: boolean;
    taxName: string;
    taxRate: number;
    allowCreditSales: boolean;
  } | null;
  unreadNotifications: number;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetProductInput {
  id: string;
}
export interface GetProductOutput {
  id: string;
  name: string;
  brand: string;
  model: string;
  categoryId: string;
  sellingPrice: number;
  wholesalePrice: number | null;
  quantity: number;
  minStock: number;
  trackSerial: boolean;
  imageUrl: string | null;
  barcode: string | null;
  sku: string;
  storage: string;
  colour: string;
  ram: string;
  condition: string;
  warrantyDays: number;
  purchasePrice: number;
  description: string;
  supplierId: string | null;
  status: string;
  createdAt: string;
}
export function getProduct(input: GetProductInput): Promise<GetProductOutput> {
  const { id, ...rest } = input;
  return api.get<GetProductOutput>(`/api/public/products/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetReportInput {
  from: string;
  to: string;
}
export interface GetReportOutput {
  summary: {
    grossSales: number;
    discounts: number;
    tax: number;
    refunds: number;
    netSales: number;
    cogs: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
    transactions: number;
    balances: number;
  };
  byDay: {
    label: string;
    sales: number;
    count?: number;
    quantity?: number;
    profit?: number;
  }[];
  byCategory: {
    label: string;
    sales: number;
    count?: number;
    quantity?: number;
    profit?: number;
  }[];
  byProduct: {
    label: string;
    sales: number;
    count?: number;
    quantity?: number;
    profit?: number;
  }[];
  byEmployee: {
    label: string;
    sales: number;
    count?: number;
    quantity?: number;
    profit?: number;
  }[];
  byPayment: {
    label: string;
    amount: number;
    count: number;
  }[];
  expensesByCategory: {
    label: string;
    amount: number;
  }[];
  refunds: {
    receiptNo: string;
    amount: number;
    reason: string;
    method: string;
    date: string;
  }[];
  customerBalances: {
    name: string;
    phone: string;
    balance: number;
  }[];
  monthly: {
    label: string;
    sales: number;
    expenses: number;
    profit: number;
  }[];
  yearly: {
    label: string;
    sales: number;
    count: number;
  }[];
}
export function getReport(input: GetReportInput): Promise<GetReportOutput> {
  return api.get<GetReportOutput>(`/api/public/reports` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetSaleInput {
  id: string;
}
export interface GetSaleOutput {
  id: string;
  receiptNo: string;
  createdAt: string;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  balance: number;
  refundedTotal: number;
  cancelReason: string | null;
  employeeName: string | null;
  profit: number | null;
  customer: {
    id: string;
    fullName: string;
    phone: string;
  } | null;
  items: {
    id: string;
    productId: string;
    unitId: string | null;
    productName: string;
    imei: string | null;
    quantity: number;
    unitPrice: number;
    discount: number;
    lineTotal: number;
    warrantyDays: number;
    returnedQty: number;
    pendingReturnQty: number;
  }[];
  payments: {
    id: string;
    method: string;
    amount: number;
    reference: string;
    createdAt: string;
    receivedBy: string | null;
  }[];
  shop: {
    shopName: string;
    phone: string;
    email: string;
    address: string;
    receiptFooter: string;
    returnPolicy: string;
    taxName: string;
    taxRate: number;
  };
}
export function getSale(input: GetSaleInput): Promise<GetSaleOutput> {
  const { id, ...rest } = input;
  return api.get<GetSaleOutput>(`/api/public/sales/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetSettingsOutput {
  shopName: string;
  phone: string;
  email: string;
  address: string;
  receiptPrefix: string;
  receiptFooter: string;
  returnPolicy: string;
  taxEnabled: boolean;
  taxName: string;
  taxRate: number;
  allowCreditSales: boolean;
  sessionHours: number;
}
export function getSettings(): Promise<GetSettingsOutput> {
  return api.get<GetSettingsOutput>(`/api/public/settings`);
}

export interface GetSetupStatusOutput {
  hasOwner: boolean;
  siteUrl: string;
}
export function getSetupStatus(): Promise<GetSetupStatusOutput> {
  return api.get<GetSetupStatusOutput>(`/api/public/setup-status`);
}

export interface GetShopLocationOutput {
  name: string;
  latitude: number | null;
  longitude: number | null;
  radiusM: number;
  networkSet: boolean;
  onShopNetwork: boolean;
  enforceNetwork: boolean;
  accessCode: string | null;
  accessCodeExpiresAt: string | null;
}
export function getShopLocation(): Promise<GetShopLocationOutput> {
  return api.get<GetShopLocationOutput>(`/api/public/location`);
}

export interface GetUnitInput {
  id: string;
}
export interface GetUnitOutput {
  unit: {
    id: string;
    productId: string;
    productName: string;
    imei1: string | null;
    imei2: string | null;
    serialNumber: string | null;
    colour: string;
    storage: string;
    purchasePrice: number;
    sellingPrice: number | null;
    warrantyDays: number;
    status: string;
    receivedAt: string;
    soldAt: string | null;
    saleId: string | null;
  };
  supplierName: string | null;
  receiptNo: string | null;
  customerName: string | null;
  history: {
    id: string;
    event: string;
    fromStatus: string | null;
    toStatus: string;
    note: string;
    userName: string;
    createdAt: string;
  }[];
}
export function getUnit(input: GetUnitInput): Promise<GetUnitOutput> {
  const { id, ...rest } = input;
  return api.get<GetUnitOutput>(`/api/public/units/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface InspectReturnedItemInput {
  id: string;
  restock: boolean;
  note?: string;
}
export interface InspectReturnedItemOutput {
  ok: boolean;
}
export function inspectReturnedItem(input: InspectReturnedItemInput): Promise<InspectReturnedItemOutput> {
  const { id, ...rest } = input;
  return api.patch<InspectReturnedItemOutput>(`/api/public/refunds/items/${encodeURIComponent(String(id))}`, rest);
}

export interface ListActivityInput {
  userId?: string;
  offset?: number;
}
export interface ListActivityOutput {
  entries: {
    id: string;
    userName: string;
    action: string;
    entity: string;
    entityId: string | null;
    before: string;
    after: string;
    createdAt: string;
  }[];
}
export function listActivity(input: ListActivityInput = {}): Promise<ListActivityOutput> {
  return api.get<ListActivityOutput>(`/api/public/activity` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListCategoriesOutput {
  categories: {
    id: string;
    name: string;
  }[];
}
export function listCategories(): Promise<ListCategoriesOutput> {
  return api.get<ListCategoriesOutput>(`/api/public/categories`);
}

export interface ListCustomersInput {
  q?: string;
  offset?: number;
}
export interface ListCustomersOutput {
  customers: {
    id: string;
    fullName: string;
    phone: string;
    email: string;
    address: string;
    createdAt: string;
    totalSpent: number | null;
    balance: number;
    purchases: number;
  }[];
}
export function listCustomers(input: ListCustomersInput = {}): Promise<ListCustomersOutput> {
  return api.get<ListCustomersOutput>(`/api/public/customers` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListEmployeesOutput {
  employees: {
    id: string;
    fullName: string;
    phone: string | null;
    email: string | null;
    active: boolean;
    canProcessReturns: boolean;
    canGiveDiscounts: boolean;
    role: string;
    createdAt: string;
  }[];
}
export function listEmployees(): Promise<ListEmployeesOutput> {
  return api.get<ListEmployeesOutput>(`/api/public/employees`);
}

export interface ListExpensesInput {
  from?: string;
  to?: string;
  offset?: number;
}
export interface ListExpensesOutput {
  expenses: {
    id: string;
    title: string;
    category: string;
    amount: number;
    expenseDate: string;
    description: string;
    paymentMethod: string;
    recordedBy: string;
  }[];
  total: number;
}
export function listExpenses(input: ListExpensesInput = {}): Promise<ListExpensesOutput> {
  return api.get<ListExpensesOutput>(`/api/public/expenses` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMovementsInput {
  productId?: string;
  type?: string;
  offset?: number;
}
export interface ListMovementsOutput {
  movements: {
    id: string;
    productId: string;
    productName: string;
    type: string;
    quantity: number;
    balanceAfter: number;
    reason: string;
    userName: string;
    createdAt: string;
  }[];
}
export function listMovements(input: ListMovementsInput = {}): Promise<ListMovementsOutput> {
  return api.get<ListMovementsOutput>(`/api/public/stock` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListNotificationsOutput {
  notifications: {
    id: string;
    type: string;
    title: string;
    body: string;
    entity: string | null;
    entityId: string | null;
    read: boolean;
    createdAt: string;
  }[];
}
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/notifications`);
}

export interface ListProductsInput {
  q?: string;
  filter?: "all" | "low" | "out" | "inactive";
  categoryId?: string;
  offset?: number;
}
export interface ListProductsOutput {
  products: {
    id: string;
    name: string;
    brand: string;
    model: string;
    categoryId: string;
    sellingPrice: number;
    wholesalePrice: number | null;
    quantity: number;
    minStock: number;
    trackSerial: boolean;
    imageUrl: string | null;
    barcode: string | null;
    sku: string;
    storage: string;
    colour: string;
    ram: string;
    condition: string;
    warrantyDays: number;
    purchasePrice: number;
    description: string;
    supplierId: string | null;
    status: string;
    createdAt: string;
  }[];
}
export function listProducts(input: ListProductsInput = {}): Promise<ListProductsOutput> {
  return api.get<ListProductsOutput>(`/api/public/products` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListPurchasesInput {
  supplierId?: string;
  offset?: number;
}
export interface ListPurchasesOutput {
  purchases: {
    id: string;
    supplierId: string | null;
    supplierName: string | null;
    reference: string;
    notes: string;
    totalCost: number;
    amountPaid: number;
    receivedAt: string;
    items: {
      productName: string;
      quantity: number;
      unitCost: number;
    }[];
  }[];
}
export function listPurchases(input: ListPurchasesInput = {}): Promise<ListPurchasesOutput> {
  return api.get<ListPurchasesOutput>(`/api/public/stock/receipts` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListRefundsInput {
  status?: "pending" | "approved" | "rejected";
  offset?: number;
}
export interface ListRefundsOutput {
  refunds: {
    id: string;
    saleId: string;
    receiptNo: string;
    customerName: string | null;
    reason: string;
    refundAmount: number;
    refundMethod: string;
    status: string;
    requestedBy: string;
    decisionNote: string;
    createdAt: string;
    items: {
      id: string;
      productName: string;
      imei: string | null;
      quantity: number;
      amount: number;
      condition: string;
      inspected: boolean;
      restocked: boolean;
    }[];
  }[];
}
export function listRefunds(input: ListRefundsInput = {}): Promise<ListRefundsOutput> {
  return api.get<ListRefundsOutput>(`/api/public/refunds` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListSalesInput {
  q?: string;
  from?: string;
  to?: string;
  status?: string;
  employeeId?: string;
  customerId?: string;
  method?: "cash" | "mtn_momo" | "telecel_cash" | "at_money" | "bank_transfer" | "card";
  productId?: string;
  owing?: boolean;
  offset?: number;
}
export interface ListSalesOutput {
  sales: {
    id: string;
    receiptNo: string;
    createdAt: string;
    status: string;
    total: number;
    amountPaid: number;
    balance: number;
    customerName: string | null;
    employeeName: string;
  }[];
}
export function listSales(input: ListSalesInput = {}): Promise<ListSalesOutput> {
  return api.get<ListSalesOutput>(`/api/public/sales` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListSellableUnitsInput {
  productId: string;
}
export interface ListSellableUnitsOutput {
  units: {
    id: string;
    imei1: string | null;
    imei2: string | null;
    serialNumber: string | null;
    colour: string;
    storage: string;
    sellingPrice: number;
    warrantyDays: number;
    status?: string;
  }[];
}
export function listSellableUnits(input: ListSellableUnitsInput): Promise<ListSellableUnitsOutput> {
  const { productId, ...rest } = input;
  return api.get<ListSellableUnitsOutput>(`/api/public/catalog/${encodeURIComponent(String(productId))}/units` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListSuppliersOutput {
  suppliers: {
    id: string;
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    address: string;
    purchasesTotal: number;
    balance: number;
    products: number;
  }[];
}
export function listSuppliers(): Promise<ListSuppliersOutput> {
  return api.get<ListSuppliersOutput>(`/api/public/suppliers`);
}

export interface LookupCodeInput {
  code: string;
}
export interface LookupCodeOutput {
  product: {
    id: string;
    name: string;
    brand: string;
    model: string;
    categoryId: string;
    sellingPrice: number;
    wholesalePrice: number | null;
    quantity: number;
    minStock: number;
    trackSerial: boolean;
    imageUrl: string | null;
    barcode: string | null;
    sku: string;
    storage: string;
    colour: string;
    ram: string;
    condition: string;
    warrantyDays: number;
  } | null;
  unit: {
    id: string;
    imei1: string | null;
    imei2: string | null;
    serialNumber: string | null;
    colour: string;
    storage: string;
    sellingPrice: number;
    warrantyDays: number;
    status?: string;
  } | null;
}
export function lookupCode(input: LookupCodeInput): Promise<LookupCodeOutput> {
  return api.get<LookupCodeOutput>(`/api/public/catalog/lookup` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface MarkNotificationsReadOutput {
  ok: boolean;
}
export function markNotificationsRead(): Promise<MarkNotificationsReadOutput> {
  return api.post<MarkNotificationsReadOutput>(`/api/public/notifications`);
}

export interface PaySupplierInput {
  id: string;
  amount: number;
}
export interface PaySupplierOutput {
  ok: boolean;
}
export function paySupplier(input: PaySupplierInput): Promise<PaySupplierOutput> {
  const { id, ...rest } = input;
  return api.patch<PaySupplierOutput>(`/api/public/stock/receipts/${encodeURIComponent(String(id))}`, rest);
}

export interface ReceiveStockInput {
  supplierId?: string | null;
  reference?: string;
  notes?: string;
  amountPaid?: number;
  /**
   * @minItems 1
   * @maxItems 100
   */
  items: {
    productId: string;
    quantity?: number;
    unitCost: number;
    /**
     * @maxItems 200
     */
    units?: {
      imei1?: string;
      imei2?: string;
      serialNumber?: string;
      colour?: string;
      storage?: string;
      sellingPrice?: number;
    }[];
  }[];
}
export interface ReceiveStockOutput {
  id: string;
}
export function receiveStock(input: ReceiveStockInput): Promise<ReceiveStockOutput> {
  return api.post<ReceiveStockOutput>(`/api/public/stock/receipts`, input);
}

export interface RequestReturnInput {
  saleId: string;
  reason: string;
  refundMethod: "cash" | "mtn_momo" | "telecel_cash" | "at_money" | "bank_transfer" | "card";
  /**
   * @minItems 1
   * @maxItems 100
   */
  items: {
    saleItemId: string;
    quantity: number;
    condition: "resalable" | "needs_inspection" | "defective";
  }[];
}
export interface RequestReturnOutput {
  id: string;
}
export function requestReturn(input: RequestReturnInput): Promise<RequestReturnOutput> {
  return api.post<RequestReturnOutput>(`/api/public/refunds`, input);
}

export interface ResetEmployeePasswordInput {
  id: string;
  password: string;
}
export interface ResetEmployeePasswordOutput {
  ok: boolean;
}
export function resetEmployeePassword(input: ResetEmployeePasswordInput): Promise<ResetEmployeePasswordOutput> {
  const { id, ...rest } = input;
  return api.post<ResetEmployeePasswordOutput>(`/api/public/employees/${encodeURIComponent(String(id))}`, rest);
}

export interface SearchCatalogInput {
  q?: string;
  categoryId?: string;
  offset?: number;
}
export interface SearchCatalogOutput {
  products: {
    id: string;
    name: string;
    brand: string;
    model: string;
    categoryId: string;
    sellingPrice: number;
    wholesalePrice: number | null;
    quantity: number;
    minStock: number;
    trackSerial: boolean;
    imageUrl: string | null;
    barcode: string | null;
    sku: string;
    storage: string;
    colour: string;
    ram: string;
    condition: string;
    warrantyDays: number;
  }[];
}
export function searchCatalog(input: SearchCatalogInput = {}): Promise<SearchCatalogOutput> {
  return api.get<SearchCatalogOutput>(`/api/public/catalog` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SearchUnitsInput {
  q?: string;
  status?: string;
  productId?: string;
  offset?: number;
}
export interface SearchUnitsOutput {
  units: {
    id: string;
    productId: string;
    productName: string;
    imei1: string | null;
    imei2: string | null;
    serialNumber: string | null;
    colour: string;
    storage: string;
    purchasePrice: number;
    sellingPrice: number | null;
    warrantyDays: number;
    status: string;
    receivedAt: string;
    soldAt: string | null;
    saleId: string | null;
  }[];
}
export function searchUnits(input: SearchUnitsInput = {}): Promise<SearchUnitsOutput> {
  return api.get<SearchUnitsOutput>(`/api/public/units` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SetUnitStatusInput {
  id: string;
  status: "in_stock" | "reserved" | "returned" | "defective" | "under_repair";
  note: string;
}
export interface SetUnitStatusOutput {
  ok: boolean;
}
export function setUnitStatus(input: SetUnitStatusInput): Promise<SetUnitStatusOutput> {
  const { id, ...rest } = input;
  return api.patch<SetUnitStatusOutput>(`/api/public/units/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateCustomerInput {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
}
export interface UpdateCustomerOutput {
  ok: boolean;
}
export function updateCustomer(input: UpdateCustomerInput): Promise<UpdateCustomerOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateCustomerOutput>(`/api/public/customers/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateEmployeeInput {
  id: string;
  fullName?: string;
  phone?: string;
  active?: boolean;
  canProcessReturns?: boolean;
  canGiveDiscounts?: boolean;
}
export interface UpdateEmployeeOutput {
  ok: boolean;
}
export function updateEmployee(input: UpdateEmployeeInput): Promise<UpdateEmployeeOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateEmployeeOutput>(`/api/public/employees/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateProductInput {
  name?: string;
  brand?: string;
  model?: string;
  categoryId?: string;
  description?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  wholesalePrice?: number | null;
  barcode?: string | null;
  sku?: string;
  minStock?: number;
  supplierId?: string | null;
  status?: "active" | "inactive";
  warrantyDays?: number;
  storage?: string;
  colour?: string;
  ram?: string;
  condition?: "new" | "used" | "refurbished";
  trackSerial?: boolean;
  id: string;
}
export interface UpdateProductOutput {
  id: string;
  name: string;
  brand: string;
  model: string;
  categoryId: string;
  sellingPrice: number;
  wholesalePrice: number | null;
  quantity: number;
  minStock: number;
  trackSerial: boolean;
  imageUrl: string | null;
  barcode: string | null;
  sku: string;
  storage: string;
  colour: string;
  ram: string;
  condition: string;
  warrantyDays: number;
  purchasePrice: number;
  description: string;
  supplierId: string | null;
  status: string;
  createdAt: string;
}
export function updateProduct(input: UpdateProductInput): Promise<UpdateProductOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateProductOutput>(`/api/public/products/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateSettingsInput {
  shopName?: string;
  phone?: string;
  email?: string;
  address?: string;
  receiptPrefix?: string;
  receiptFooter?: string;
  returnPolicy?: string;
  taxEnabled?: boolean;
  taxName?: string;
  taxRate?: number;
  allowCreditSales?: boolean;
  sessionHours?: number;
}
export interface UpdateSettingsOutput {
  shopName: string;
  phone: string;
  email: string;
  address: string;
  receiptPrefix: string;
  receiptFooter: string;
  returnPolicy: string;
  taxEnabled: boolean;
  taxName: string;
  taxRate: number;
  allowCreditSales: boolean;
  sessionHours: number;
}
export function updateSettings(input: UpdateSettingsInput = {}): Promise<UpdateSettingsOutput> {
  return api.patch<UpdateSettingsOutput>(`/api/public/settings`, input);
}

export interface UpdateShopLocationInput {
  name?: string;
  latitude?: number;
  longitude?: number;
  radiusM?: number;
  enforceNetwork?: boolean;
  useThisNetwork?: boolean;
  forgetNetwork?: boolean;
  accessCodeHours?: number;
}
export interface UpdateShopLocationOutput {
  name: string;
  latitude: number | null;
  longitude: number | null;
  radiusM: number;
  networkSet: boolean;
  onShopNetwork: boolean;
  enforceNetwork: boolean;
  accessCode: string | null;
  accessCodeExpiresAt: string | null;
}
export function updateShopLocation(input: UpdateShopLocationInput = {}): Promise<UpdateShopLocationOutput> {
  return api.patch<UpdateShopLocationOutput>(`/api/public/location`, input);
}

export interface UpdateSupplierInput {
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  id: string;
}
export interface UpdateSupplierOutput {
  ok: boolean;
}
export function updateSupplier(input: UpdateSupplierInput): Promise<UpdateSupplierOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateSupplierOutput>(`/api/public/suppliers/${encodeURIComponent(String(id))}`, rest);
}

export interface VerifyPresenceInput {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  code?: string;
}
export interface VerifyPresenceOutput {
  ok: boolean;
  reason: string | null;
  expiresAt: string | null;
}
export function verifyPresence(input: VerifyPresenceInput = {}): Promise<VerifyPresenceOutput> {
  return api.post<VerifyPresenceOutput>(`/api/public/presence`, input);
}
