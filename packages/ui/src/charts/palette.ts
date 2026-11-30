/**
 * Categorical order for AzTrip charts. Passes the palette validator (adjacent CVD ΔE ≥ 14.8, normal-vision ΔE ≥ 22);
 * orange and amber sit under 3:1 on white, so every chart here also ships a legend with values and a text alternative.
 * Hues are assigned in this fixed order and never cycled; more than six parts fold into "Digər".
 */
export const categorical = ['#F97316', '#2563EB', '#0D9488', '#7C3AED', '#DB2777', '#CA8A04'] as const;

/** One-hue ordinal ramp (orange) for ordered stages such as a sales funnel, light to dark. */
export const orangeRamp = ['#FB923C', '#F97316', '#EA580C', '#C2410C', '#9A3412'] as const;

/** Status colours are reserved for state; they come from the design tokens, not from the categorical set. */
export const statusColors = { success: '#15803D', warning: '#A16207', danger: '#B91C1C', info: '#1D4ED8', neutral: '#6B7280' } as const;

export const chartInk = { axis: '#6B7280', grid: '#E5E7EB', surface: '#FFFFFF', text: '#18212F', textSecondary: '#4B5563' } as const;
