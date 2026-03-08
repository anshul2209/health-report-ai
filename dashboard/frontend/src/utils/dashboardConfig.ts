/**
 * Recommended dashboard structure and health scores.
 * Use these for section order, labels, and composite score definitions.
 */

export interface DashboardSection {
  key: string
  icon: string
  label: string
  /** Test names (metric keys) in this section. */
  tests: string[]
}

/** Section order and labels for the dashboard. Overview shows 12 key markers; detail views use these sections. */
export const DASHBOARD_SECTIONS: DashboardSection[] = [
  {
    key: 'cardiovascular',
    icon: '🫀',
    label: 'Cardiovascular Risk',
    tests: [
      'LDL Cholesterol, Direct',
      'HDL Cholesterol',
      'Triglyceride',
      'Apolipoprotein B (Apo B)',
      'Lipoprotein a (Lp-a)',
      'Total Cholesterol',
      'Cholesterol',
      'Non-HDL Cholesterol',
      'Total / HDL Cholesterol Ratio',
      'Total Cholesterol/HDL Ratio',
      'HDL/LDL',
      'LDL Cholesterol',
      'LDL-D/HDL Cholesterol Ratio',
      'VLDL Cholesterol',
      'CARDIO C-REACTIVE PROTEIN (HsCRP), SERUM',
      'CRP (C-Reactive Protein)-Quantitative',
    ],
  },
  {
    key: 'metabolic',
    icon: '🍬',
    label: 'Metabolic / Diabetes',
    tests: [
      'HbA1c (Glycated Haemoglobin)',
      'HbA1c (Glycated Haemoglobin) (HPLC Method)',
      'Glycosylated Haemoglobin(Hb A1c)',
      'Blood Glucose Fasting',
      'Mean Plasma Glucose',
      'Mean Plasma Glucose (Whole Blood, Calculated)',
    ],
  },
  {
    key: 'liver',
    icon: '🫁',
    label: 'Liver',
    tests: [
      'SGPT (ALT), Serum',
      'SGOT (AST), Serum',
      'Gamma Glutamyl Transferase (GGT)',
      'GGT (Gamma Glutamyl Transferase)',
      'GGTP (Gamma GT), Serum',
      'Bilirubin, Total',
      'Bilirubin (Total)',
      'Bilirubin, Direct',
      'Bilirubin, Indirect',
      'Albumin',
      'Alkaline Phosphatase (ALP), Serum',
      'ALP (Alkaline Phosphatase), Serum',
      'Alkaline Phosphatase',
      'ALT/AST Ratio',
      'Protein, Total',
      'Total Protein',
      'Globulin',
      'A/G Ratio',
    ],
  },
  {
    key: 'kidney',
    icon: '🫘',
    label: 'Kidney',
    tests: [
      'Creatinine',
      'Blood Urea Nitrogen (BUN)',
      'Blood Urea Nitrogen',
      'Urea, Blood',
      'Uric Acid, Serum',
      'Uric Acid',
      'Sodium, Serum',
      'Potassium, Serum',
      'Chloride',
      'Calcium, Serum',
      'Calcium (Total)',
      'Phosphorous',
      'BUN / Creatinine Ratio',
      'Urea / Creatinine Ratio',
      'Microalbumin Urine, Spot',
      'eGFR by MDRD',
      'eGFR by CKD EPI 2021',
    ],
  },
  {
    key: 'blood',
    icon: '🩸',
    label: 'Blood / CBC',
    tests: [
      'Haemoglobin (Hb)',
      'Haemoglobin',
      'TLC (Total Leucocyte Count)',
      'Total Leucocyte Count (TLC)',
      'RBC Count',
      'Platelet Count',
      'Packed Cell Volume',
      'MCV',
      'MCH',
      'MCHC',
      'RDW-SD',
      'RDW',
      'Erythrocyte Sedimentation Rate (ESR)',
      'Neutrophil',
      'Neutrophils',
      'Lymphocyte',
      'Lymphocytes',
      'Eosinophils',
      'Monocytes',
      'Basophils',
      'MPV',
      'Absolute Neutrophil Count',
      'Absolute Lymphocyte Count',
      'Absolute Eosinophil Count',
      'Absolute Monocyte Count',
      'Absolute Basophil Count',
    ],
  },
  {
    key: 'nutrition',
    icon: '💊',
    label: 'Nutrition',
    tests: [
      'Vitamin D, 25 Hydroxy',
      '25 Hydroxy, Vitamin D',
      'Vitamin B12 Level',
      'Vitamin B12',
      'FERRITIN SERUM',
      'Iron, Serum',
      'IRON, Serum',
      'Iron Studies with Ferritin',
      'Total Iron Binding Capacity',
      'Total Iron Binding capacity',
      'Transferrin Saturation',
      'Unsaturated Iron Binding Capacity',
    ],
  },
  {
    key: 'thyroid',
    icon: '🦋',
    label: 'Thyroid',
    tests: [
      'Thyroid Stimulating Hormone (TSH)',
      'TSH Ultra Sensitive',
      'TSH',
      'Free Triiodothyronine (FT3)',
      'Free Thyroxine (FT4)',
      'T3 (Total)',
      'T4 (Total)',
      'TFT (Thyroid Function Test) Free',
    ],
  },
  {
    key: 'urine',
    icon: '🧪',
    label: 'Urine',
    tests: [
      'Volume',
      'pH, Urine',
      'Specific Gravity',
      'R.B.C.',
      'Pus Cells',
      'Epithelial Cells',
    ],
  },
]

/** Health scores: composite scores from multiple markers. Used for gauge / current health view. */
export interface HealthScoreDef {
  id: string
  label: string
  description: string
  /** Short one-liner for the card (e.g. "Heart & vessel risk"). */
  oneLiner: string
  /** Test names that contribute to this score. */
  metrics: string[]
}

export const HEALTH_SCORES: HealthScoreDef[] = [
  {
    id: 'cardiovascular-risk',
    label: 'Cardiovascular Risk Score',
    description: 'LDL, ApoB, hsCRP, Triglycerides, HDL',
    oneLiner: 'Heart & vessel risk',
    metrics: [
      'LDL Cholesterol, Direct',
      'Apolipoprotein B (Apo B)',
      'CARDIO C-REACTIVE PROTEIN (HsCRP), SERUM',
      'CRP (C-Reactive Protein)-Quantitative',
      'Triglyceride',
      'HDL Cholesterol',
    ],
  },
  {
    id: 'metabolic',
    label: 'Metabolic Score',
    description: 'HbA1c, Triglycerides, Uric acid, ALT',
    oneLiner: 'Blood sugar & metabolism',
    metrics: [
      'HbA1c (Glycated Haemoglobin)',
      'HbA1c (Glycated Haemoglobin) (HPLC Method)',
      'Triglyceride',
      'Uric Acid, Serum',
      'SGPT (ALT), Serum',
    ],
  },
  {
    id: 'deficiency',
    label: 'Deficiency Score',
    description: 'Vitamin D, B12, Ferritin',
    oneLiner: 'Vitamins & iron stores',
    metrics: [
      'Vitamin D, 25 Hydroxy',
      'Vitamin B12 Level',
      'FERRITIN SERUM',
    ],
  },
  {
    id: 'organ-health',
    label: 'Liver & Kidney Health',
    description: 'Liver enzymes, creatinine, kidney markers',
    oneLiner: 'Liver & kidney function',
    metrics: [
      'SGPT (ALT), Serum',
      'SGOT (AST), Serum',
      'Creatinine',
      'Blood Urea Nitrogen (BUN)',
      'Uric Acid, Serum',
      'Microalbumin Urine, Spot',
    ],
  },
]

/** Chart type by use case (for future implementation). */
export const CHART_TYPE_BY_USE = {
  yearlyTrend: 'line' as const,
  multiMarkers: 'smallMultiples' as const,
  currentHealth: 'gauge' as const,
  ranges: 'shadedLineChart' as const,
}

export type ChartUse = keyof typeof CHART_TYPE_BY_USE

/** 8 core biomarkers for Overview "Key Trends" (plain-language focus). */
export const CORE_TREND_MARKERS = [
  'HbA1c (Glycated Haemoglobin)',
  'HbA1c (Glycated Haemoglobin) (HPLC Method)',
  'LDL Cholesterol, Direct',
  'HDL Cholesterol',
  'Triglyceride',
  'SGPT (ALT), Serum',
  'Creatinine',
  'Vitamin D, 25 Hydroxy',
  'FERRITIN SERUM',
] as const
