// Grafik batang untuk membandingkan total pemasukan dan pengeluaran per periode.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '../../shared/lib/formatters.js';

// Tooltip yang menampilkan nominal pemasukan dan pengeluaran saat grafik diarahkan.
function ChartTooltip({ active, label, payload }) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="border-line bg-surface-raised min-w-44 rounded-xl border p-3 text-xs">
      <p className="text-copy mb-2 font-semibold">{label}</p>
      {payload.map((item) => (
        <div key={item.dataKey} className="mt-1 flex items-center justify-between gap-4">
          <span style={{ color: item.color }}>{item.name}</span>
          <strong className="text-copy font-semibold">{formatCurrency(item.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export function FinanceChart({ data }) {
  return (
    <div className="h-[300px] w-full sm:h-[340px] lg:h-[360px] 2xl:h-[400px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 4, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#263343" strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#93a4b8', fontSize: 11 }}
            interval="preserveStartEnd"
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#93a4b8', fontSize: 11 }}
            tickFormatter={(value) => formatCurrency(value, true)}
            width={82}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#ffffff0a' }} />
          <Bar
            dataKey="income"
            name="Pemasukan"
            fill="#059669eb"
            minPointSize={2}
            radius={[5, 5, 0, 0]}
          />
          <Bar
            dataKey="expense"
            name="Pengeluaran"
            fill="#ef4444eb"
            minPointSize={2}
            radius={[5, 5, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
