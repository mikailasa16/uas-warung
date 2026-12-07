// Satu pintu akses data server MySQL.
import { remote, setUnauthorizedHandler } from './remoteApi';

const METHODS = [
  'me', 'listCategories', 'createCategory', 'updateCategory', 'deleteCategory',
  'listProducts', 'getProductByBarcode', 'createProduct', 'updateProduct', 'deleteProduct',
  'listSuppliers', 'createSupplier', 'updateSupplier', 'deleteSupplier',
  'listPurchases', 'getPurchase', 'createPurchase', 'updatePurchase', 'receivePurchase', 'cancelPurchase', 'deletePurchase',
  'checkout', 'myTransactions', 'dashboard', 'reportTransactions',
];

export const dataService = {
  onUnauthorized: setUnauthorizedHandler,

  async login(username, password) {
    const r = await remote.login(username, password);
    return { ...r, mode: 'api' };
  },
};

METHODS.forEach((m) => {
  dataService[m] = (...args) => remote[m](...args);
});
