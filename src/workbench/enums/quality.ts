export const ECC_VALUES = ['Low', 'Medium', 'Quartile', 'High'] as const;

export type ECC = (typeof ECC_VALUES)[number];
