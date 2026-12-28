import { useEffect, useState } from 'react';
import {
  Package,
  AlertTriangle,
  DollarSign,
  ArrowLeftRight,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalProductos: 0,
    valorInventario: 0,
    alertasCount: 0,
    movimientosCount: null,
  });
  const [sugerencias, setSugerencias] = useState([]);

  const cargarDatosDashboard = async () => {
    setLoading(true);
    setError('');

    try {
      const [resInventarios, resProductos, resCategorias, resMovimientos] =
        await Promise.all([
          axiosClient.get('/inventarios'),
          axiosClient.get('/productos'),
          axiosClient.get('/categorias'),
          axiosClient.get('/movimientos').catch(() => null),
        ]);

      const inventarios = Array.isArray(resInventarios.data)
        ? resInventarios.data
        : [];
      const productos = Array.isArray(resProductos.data)
        ? resProductos.data
        : [];
      const categorias = Array.isArray(resCategorias.data)
        ? resCategorias.data
        : [];

      let valorTotalInventario = 0;
      let alertasCount = 0;
      const listaSugerencias = [];

      inventarios.forEach((inv, idx) => {
        const prod =
          productos.find((p) => p.idProducto == inv.idProducto) || {};
        const cat =
          categorias.find((c) => c.idCategoria == prod.idCategoria) || {};

        const stockBodega = Number(inv.cantidadBodega) || 0;
        const stockMostrador = Number(inv.cantidadMostrador) || 0;
        const stockTotal = stockBodega + stockMostrador;
        const precio = Number(prod.precio) || 0;
        const stockMinimo =
          prod.stockMinimo !== undefined && prod.stockMinimo !== null
            ? Number(prod.stockMinimo)
            : 5;

        valorTotalInventario += precio * stockTotal;

        if (stockTotal <= stockMinimo) {
          alertasCount++;
          const cantidadSugerida = Math.max(0, stockMinimo * 2 - stockTotal);
          const agotado = stockTotal === 0;

          listaSugerencias.push({
            key: inv.idInventario ?? inv.idProducto ?? idx,
            nombreProducto: prod.nombreProducto || 'Sin Nombre',
            nombreCategoria: cat.nombreCategoria || 'Sin Categoría',
            stockTotal,
            agotado,
            cantidadSugerida,
          });
        }
      });

      const movimientosData = Array.isArray(resMovimientos?.data)
        ? resMovimientos.data.length
        : null;

      setStats({
        totalProductos: productos.length,
        valorInventario: valorTotalInventario,
        alertasCount,
        movimientosCount: movimientosData,
      });
      setSugerencias(listaSugerencias);
    } catch (err) {
      const status = err.response?.status;
      setError(
        status === 404
          ? 'Alguna ruta del dashboard devolvió 404 (revisa /inventarios, /productos, /categorias o /movimientos en Network).'
          : 'No se pudieron cargar los datos del dashboard. Verifica sesión y backend.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatosDashboard();
  }, []);

  const cards = [
    {
      title: 'Total Productos',
      value: loading ? '...' : stats.totalProductos,
      subtitle: 'Catálogo registrado',
      icon: Package,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Valor del Inventario',
      value: loading
        ? '...'
        : `$ ${stats.valorInventario.toLocaleString('es-CO')}`,
      subtitle: 'Bodega + Mostrador',
      icon: DollarSign,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      title: 'Alertas de Stock',
      value: loading ? '...' : stats.alertasCount,
      subtitle: 'En mínimo o agotados',
      icon: AlertTriangle,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Movimientos Hoy',
      value: loading
        ? '...'
        : stats.movimientosCount !== null
          ? stats.movimientosCount
          : '—',
      subtitle:
        stats.movimientosCount !== null
          ? 'Registros recientes'
          : 'Endpoint no disponible',
      icon: ArrowLeftRight,
      accent: 'bg-violet-50 text-violet-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hola, {user?.nombre || 'Administrador'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Resumen calculado desde inventarios, productos y categorías.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarDatosDashboard}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {cards.map(({ title, value, subtitle, icon: Icon, accent }) => (
          <div
            key={title}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500">{title}</p>
              <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums truncate">
                {value}
              </p>
              <p className="text-xs text-slate-400 mt-1.5">{subtitle}</p>
            </div>
            <div className={`p-3 rounded-xl shrink-0 ${accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Sugerencias de reabastecimiento
          </h2>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 tabular-nums">
            {stats.alertasCount} Sugerencias
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 font-semibold">Producto</th>
                <th className="px-6 py-3 font-semibold">Categoría</th>
                <th className="px-6 py-3 font-semibold">Stock actual</th>
                <th className="px-6 py-3 font-semibold">Estado</th>
                <th className="px-6 py-3 font-semibold">Sugerido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    Cargando sugerencias...
                  </td>
                </tr>
              ) : sugerencias.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    ¡Excelente! No hay productos con stock crítico en este momento.
                  </td>
                </tr>
              ) : (
                sugerencias.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      {row.nombreProducto}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                        {row.nombreCategoria}
                      </span>
                    </td>
                    <td
                      className={`px-6 py-3.5 font-semibold tabular-nums ${
                        row.agotado ? 'text-red-600' : 'text-amber-600'
                      }`}
                    >
                      {row.stockTotal} unid.
                    </td>
                    <td className="px-6 py-3.5">
                      {row.agotado ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200/70">
                          Agotado
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                          Stock Crítico
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-bold text-emerald-600 tabular-nums">
                      + {row.cantidadSugerida} unid.
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}