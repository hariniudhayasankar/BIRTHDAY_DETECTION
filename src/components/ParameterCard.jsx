import React from 'react';
import { ChartNoAxesColumnIncreasing } from 'lucide-react';

export default function ParameterCard({ parameter, updatedAt, onClick }) {
  return (
    <button className="parameter-card" onClick={onClick} aria-label={`Open ${parameter.label} notification`}>
      <ChartNoAxesColumnIncreasing className="parameter-icon" size={16} aria-hidden="true" />
      <span className="parameter-label">{parameter.label}</span>
      <strong className="parameter-value">
        {parameter.value}{parameter.unit && <small> {parameter.unit}</small>}
      </strong>
      <time>{updatedAt}</time>
    </button>
  );
}