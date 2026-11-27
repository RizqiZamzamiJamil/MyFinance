// Grafik batang pemasukan vs pengeluaran per periode.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '../../shared/lib/formatters.js';

function ChartTooltip({ active, label, payload }) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="border-line bg-surface min-w-40 rounded-xl border p-3 text-sm">
      <p className="text-copy mb-1 font-bold">{label}</p>
      {payload.map((item) => (
        <div key={item.dataKey} className="mt-1 flex items-center justify-between gap-4">
          <span style={{ color: item.color }}>{item.name}</span>
          <strong className="text-copy">{formatCurrency(item.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export function FinanceChart({ data }) {
  return (
    <div className="h-[220px] w-full sm:h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid
            stroke="#4a5a4f"
            strokeOpacity={0.2}
            strokeDasharray="4 4"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            tick={{ fill: '#4a5950', fontSize: 12 }}
            interval="preserveStartEnd"
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickMargin={6}
            tick={{ fill: '#4a5950', fontSize: 12 }}
            tickFormatter={(value) => formatCurrency(value, true)}
            width={68}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#4a5a4f14' }} />
          <Bar dataKey="income" name="Masuk" fill="#2b8a57" minPointSize={2} />
          <Bar dataKey="expense" name="Keluar" fill="#cf4a5e" minPointSize={2} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
