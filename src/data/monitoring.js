export const initialSystems = [
  { id: 'plc', name: 'PLC Monitoring', health: 98, response: 24 },
  { id: 'gateway', name: 'Gateway Monitoring', health: 94, response: 46 },
  { id: 'cloud', name: 'Cloud Monitoring', health: 91, response: 82 },
  { id: 'api', name: 'API Monitoring', health: 87, response: 116 },
  { id: 'dashboard', name: 'Dashboard Monitoring', health: 96, response: 38 },
];

export const initialParameters = [
  { id: 'utility', label: 'Machine Utility', value: '26.50', unit: '%', systemId: 'plc' },
  { id: 'production', label: 'Production (Tonnage)', value: '294.440', unit: 't', systemId: 'plc' },
  { id: 'energy', label: 'Total Energy', value: '0.0', unit: 'kWh', systemId: 'gateway' },
  { id: 'energy-casting', label: 'Energy per Casting', value: '0.0000', unit: 'kWh/kg', systemId: 'cloud' },
  { id: 'blast-time', label: 'Blast Time', value: '7d 14h 49m', unit: '', systemId: 'plc' },
  { id: 'cycles', label: 'Blast Cycles', value: '2,772', unit: '', systemId: 'gateway' },
  { id: 'refill-time', label: 'Avg Shot Refill Time', value: '13h 21m', unit: '', systemId: 'api' },
  { id: 'last-refill', label: 'Last Shot Refill', value: '20/11/2026, 6:31:02 pm', unit: '', systemId: 'dashboard' },
  { id: 'shots-usage', label: 'Effective Shots Usage', value: '0.00', unit: 'g/kg', systemId: 'cloud' },
];

export const spareParts = [
  { name: 'Blade', hours: 69, limit: 100 },
  { name: 'Blade Mounting Piece', hours: 42, limit: 100 },
  { name: 'Liner Plate', hours: 112, limit: 200 },
  { name: 'Impeller', hours: 86, limit: 120 },
];

export const systemForId = (id) => initialSystems.find((system) => system.id === id);
