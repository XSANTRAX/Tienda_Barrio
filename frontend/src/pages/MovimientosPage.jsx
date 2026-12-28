import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  RotateCcw,
  CalendarRange,
  ArrowLeftRight,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function MovimientosPage() {
  const [movimientos, setMovimientos] = useState([]);
  const [inventarios, setInventarios] = useState([]);
  const [productos, setProductos] = useState([]);

  const [loading, setLoading] = useState(true);
  const [filteringDates, setFilteringDates] = useState(false);
  const [error, setError] = useState('');

  const [tipoFiltro, setTipoFiltro] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [rangoActivo, setRangoActivo] = useState(false);

  const cargarTodo = async () => {
    setLoading(true);
    setError('');
    setRangoActivo(false);

    try {
      const [resMovs, resInvs, resProds] = await Promise.all([
        axiosClient.get('/movimientos'),
        axiosClient.get('/inventarios'),
        axiosClient.get('/productos'),
      ]);

      setMovimientos(Array.isArray(resMovs.data) ? resMovs.data : []);
      setInventarios(Array.isArray(resInvs.data) ? resInvs.data : []);
      setProductos(Array.isArray(resProds.data) ? resProds.data : []);
    } catch (err) {
      console.error('Error cargando el historial de movimientos:', err);
      setError('Error al cargar los datos del servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const mapaInventarios = useMemo(() => {
    const map = new Map();
    inventarios.forEach((inv) => {
      const id = inv.idInventario ?? inv.id;
      if (id !== undefined) map.set(String(id), inv);
    });
    return map;
  }, [inventarios]);

  const mapaProductos = useMemo(() => {
    const map = new Map();
    productos.forEach((prod) => {
      const id = prod.idProducto ?? prod.id;
      if (id !== undefined) map.set(String(id), prod);
    });
    return map;
  }, [productos]);

  const filasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return [...movimientos]
      .reverse()
      .map((mov, idx) => {
        const inv = mapaInventarios.get(String(mov.idInventario)) || {};
        const prod = mapaProductos.get(String(inv.idProducto)) || {};
        const nombreProducto = prod.nombreProducto || 'Producto Desconocido';
        const tipo = mov.tipoMovimiento || 'N/A';

        let fechaTexto = 'Sin fecha';
        if (mov.fechaMovimiento) {
          fechaTexto = new Date(mov.fechaMovimiento).toLocaleString('es-CO', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          });
        }

        return {
          key: mov.idMovimiento ?? `mov-${idx}`,
          idMovimiento: mov.idMovimiento ?? '-',
          fechaTexto,
          nombreProducto,
          tipo,
          cantidad: mov.cantidad ?? 0,
          descripcion: mov.descripcion || 'Registro automático',
        };
      })
      .filter((row) => {
        const coincideTipo = !tipoFiltro || row.tipo === tipoFiltro;
        const coincideTexto =
          !q ||
          row.nombreProducto.toLowerCase().includes(q) ||
          String(row.idMovimiento).toLowerCase().includes(q);
        return coincideTipo && coincideTexto;
      });
  }, [movimientos, mapaInventarios, mapaProductos, tipoFiltro, busqueda]);

  const handleFiltrarPorFechas = async (e) => {
    e.preventDefault();
    if (!fechaInicio || !fechaFin) {
      setError('Por favor selecciona ambas fechas (Inicio y Fin).');
      return;
    }

    setFilteringDates(true);
    setError('');

    try {
      const inicioFormatted = `${fechaInicio}T00:00:00`;
      const finFormatted = `${fechaFin}T23:59:59`;

      const { data } = await axiosClient.get('/movimientos/fechas', {
        params: { inicio: inicioFormatted, fin: finFormatted },
      });

      setMovimientos(Array.isArray(data) ? data : []);
      setRangoActivo(true);
    } catch (err) {
      console.error('Error al filtrar por fechas:', err);
      setError('No se pudieron obtener los movimientos por fecha.');
    } finally {
      setFilteringDates(false);
    }
  };

  const handleLimpiarFiltros = async () => {
    setTipoFiltro('');
    setBusqueda('');
    setFechaInicio('');
    setFechaFin('');
    if (rangoActivo) {
      await cargarTodo();
    } else {
      setError('');
    }
  };

  const badgeEstilo = (tipo) => {
    if (tipo === 'ENTRADA') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (tipo === 'SALIDA') return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Movimientos
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Historial de entradas, salidas y ajustes de inventario.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarTodo}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {/* Filtros locales + rango de fechas */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por producto o ID de movimiento..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <select
            value={tipoFiltro}
            onChange={(e) => setTipoFiltro(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          >
            <option value="">Todos los tipos</option>
            <option value="ENTRADA">ENTRADA</option>
            <option value="SALIDA">SALIDA</option>
          </select>
        </div>

        <form
          onSubmit={handleFiltrarPorFechas}
          className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1 border-t border-slate-100"
        >
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Fecha inicio
            </label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Fecha fin
            </label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={filteringDates}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              <CalendarRange className="w-4 h-4" />
              <span>{filteringDates ? 'Filtrando...' : 'Filtrar fechas'}</span>
            </button>

            <button
              type="button"
              onClick={handleLimpiarFiltros}
              title="Limpiar filtros"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 font-semibold">ID</th>
                <th className="px-5 py-3 font-semibold">Fecha</th>
                <th className="px-5 py-3 font-semibold">Producto</th>
                <th className="px-5 py-3 font-semibold">Tipo</th>
                <th className="px-5 py-3 font-semibold">Cantidad</th>
                <th className="px-5 py-3 font-semibold">Descripción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    Cargando movimientos...
                  </td>
                </tr>
              ) : filasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    <div className="inline-flex flex-col items-center gap-2">
                      <ArrowLeftRight className="w-6 h-6 text-slate-300" />
                      <span>No hay movimientos registrados o que coincidan con los filtros.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filasFiltradas.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-800 tabular-nums">
                      # {row.idMovimiento}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                      {row.fechaTexto}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {row.nombreProducto}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeEstilo(row.tipo)}`}
                      >
                        {row.tipo}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 tabular-nums">
                      {row.cantidad}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {row.descripcion}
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