import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Warehouse,
  Tags,
  Truck,
  ArrowLeftRight,
  FileSpreadsheet,
  LogOut,
  Store,
  Moon,
  Sun,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/productos", label: "Productos", icon: Package },
  { to: "/movimientos", label: "Movimientos", icon: ArrowLeftRight },
  { to: "/categorias", label: "Categorías", icon: Tags },
  { to: "/proveedores", label: "Proveedores", icon: Truck },
  { to: "/reportes", label: "Reportes", icon: FileSpreadsheet },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const handleLogout = () => {
    if (!window.confirm("¿Estás seguro de que deseas cerrar sesión?")) return;
    sessionStorage.clear();
    localStorage.removeItem("authToken");
    navigate("/login", { replace: true });
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-slate-50 flex">
      {/* Sidebar fijo: nunca se desplaza ni se encoge con tablas largas */}
      <aside className="w-64 shrink-0 h-full bg-white border-r border-slate-200 flex flex-col overflow-y-auto">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">
              Tienda Barrio
            </p>
            <p className="text-xs text-slate-500 truncate">Control de stock</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Pie del sidebar con usuario y salir */}
        <div className="p-3 border-t border-slate-100">
          <div className="px-3 py-2 mb-2 rounded-xl bg-slate-50">
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Sesión activa
            </p>
            <p className="text-sm font-semibold text-slate-800 truncate">
              {user?.nombre || "Usuario"}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Columna derecha: header fijo + área con scroll independiente */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <header className="h-16 shrink-0 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-700">
            Panel de Administración
          </span>
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label="Cambiar tema"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700"
          >
            {darkMode ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Modo claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-700" />
                <span>Modo oscuro</span>
              </>
            )}
          </button>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
