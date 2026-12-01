import React from 'react';
import {
  Bar, CartesianGrid, ComposedChart, Legend, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis,
} from 'recharts';

export default function RefillChart({ data, onBarClick }) {
  return (
    <div className="refill-chart" aria-label="Demo blast cycles and refill weight chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 28 }}>
          <CartesianGrid stroke="#e4e6e9" strokeDasharray="3 4" vertical />
          <XAxis dataKey="date" angle={-38} textAnchor="end" interval={2} height={57} tick={{ fill: '#777f89', fontSize: 10 }} axisLine={{ stroke: '#cdd2d7' }} tickLine={false} />
          <YAxis yAxisId="cycles" domain={[0, 1250]} ticks={[0, 250, 500, 750, 1000, 1250]} tick={{ fill: '#2379d2', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="weight" orientation="right" domain={[0, 300]} ticks={[0, 100, 200, 300]} tick={{ fill: '#f27920', fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e3e5e8', borderRadius: 8, color: '#20252b', fontSize: 12 }} />
          <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 11, color: '#4c5662' }} />
          <Bar yAxisId="cycles" dataKey="cycles" name="Blast cycles in the interval" fill="#2879d0" maxBarSize={20} radius={[2, 2, 0, 0]} onClick={onBarClick} cursor="pointer" />
          <Scatter yAxisId="weight" dataKey="weight" name="Refill weight (kg)" fill="#f27816" onClick={onBarClick} cursor="pointer" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}