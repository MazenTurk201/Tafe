import Main from '@/components/Pages/MainPage';
import NotFound from '@/components/Pages/404NotFoundPage';
import OrdersPage from '@/components/Pages/Orders/OrdersPage';
import OrderDetailsPage from '@/components/Pages/Orders/OrderDetailsPage';
import NewOrderPage from '@/components/Pages/Orders/NewOrderPage';
import UnitsPage from '@/components/Pages/UnitsPage';
import CategoriesPage from '@/components/Pages/CategoriesPage';
import IngredientsPage from '@/components/Pages/IngredientsPage';
import MenuPage from '@/components/Pages/MenuPage';
import ProfilePage from '@/components/Pages/ProfilePage';
import EmployeeManagementPage from '@/components/Pages/EmployeeManagementPage';
import ProductsPage from '@/components/Pages/ProductPage';
import ExpensesPage from '@/components/Pages/ExpensePage';
import SuppliersPage from '@/components/Pages/Suppliers/SuppliersPage';
import SuppliersPageEnvoice from '@/components/Pages/Suppliers/SuppliersPageEnvoice';
import SuppliersPageEnvoiceDetails from '../Pages/Suppliers/SuppliersPageEnvoiceDetails';
import TablesPage from '@/components/Pages/TablesPage';
import CustomersPage from '@/components/Pages/CustomersPage';
import AttendancePage from '@/components/Pages/AttendancePage';
import SalaryPaymentsPage from '@/components/Pages/SalaryPaymentsPage';
import DeliveryPage from '@/components/Pages/DeliveryPage';
import InventoryCountPage from '@/components/Pages/InventoryCountPage';
import ShiftsPage from '@/components/Pages/ShiftsPage';

export const routes = [
  { path: '/', element: <Main /> },
  { path: "/orders", element: <OrdersPage />, },
  { path: "/orders/new", element: <NewOrderPage />, },
  { path: "/orders/:id", element: <OrderDetailsPage />, },
  { path: "/tables", element: <TablesPage />, },
  { path: "/customers", element: <CustomersPage />, },
  { path: "/attendance", element: <AttendancePage />, },
  { path: "/shifts", element: <ShiftsPage />, },
  { path: "/salaries", element: <SalaryPaymentsPage />, },
  { path: "/delivery", element: <DeliveryPage />, },
  { path: "/inventory-count", element: <InventoryCountPage />, },
  { path: "/units", element: <UnitsPage />, },
  { path: "/categories", element: <CategoriesPage />, },
  { path: "/ingredients", element: <IngredientsPage />, },
  { path: "/menu", element: <MenuPage />, },
  { path: "/profile", element: <ProfilePage />, },
  { path: "/employees", element: <EmployeeManagementPage />, },
  { path: "/products", element: <ProductsPage />, },
  { path: "/expenses", element: <ExpensesPage />, },
  { path: "/suppliers", element: <SuppliersPage />, },
  { path: "/suppliers/:id", element: <SuppliersPageEnvoice />, },
  { path: "/suppliers/:id/:itemId/Details", element: <SuppliersPageEnvoiceDetails />, },
  { path: '*', element: <NotFound /> }
];