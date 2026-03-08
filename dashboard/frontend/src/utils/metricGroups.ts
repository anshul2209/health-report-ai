export interface MetricGroup {
  key: string
  icon: string
  label: string
  tests: string[]
}

/** Dashboard sections: order and labels match recommended UX (Cardiovascular Risk, Metabolic / Diabetes, Liver, Kidney, Blood / CBC, Nutrition, Thyroid, Urine). */
import { DASHBOARD_SECTIONS } from './dashboardConfig'
export const METRIC_GROUPS: MetricGroup[] = DASHBOARD_SECTIONS

export const TEST_TO_GROUP: Record<string, string> = {}
METRIC_GROUPS.forEach(g => g.tests.forEach(t => { TEST_TO_GROUP[t] = g.key }))

export { HEALTH_SCORES, CHART_TYPE_BY_USE } from './dashboardConfig'

/**
 * Key metrics shown in Summary / For your doctor.
 * Order and rationale:
 * | Category     | Metric              | Why it matters                     |
 * | ------------ | ------------------- | ---------------------------------- |
 * | Blood health | Hemoglobin (Hb)     | anemia / oxygen capacity           |
 * | Inflammation | CRP / hsCRP         | systemic inflammation & heart risk |
 * | Diabetes     | HbA1c               | 3-month blood sugar control        |
 * | Lipids       | LDL Cholesterol     | strongest heart risk driver        |
 * | Lipids       | HDL Cholesterol     | protective cholesterol             |
 * | Lipids       | Triglycerides       | metabolic health                   |
 * | Liver        | ALT (SGPT)          | liver inflammation / fatty liver   |
 * | Kidney       | Creatinine          | kidney function                    |
 * | Kidney       | Uric Acid           | metabolic syndrome / gout          |
 * | Iron         | Ferritin            | iron stores                        |
 * | Vitamins     | Vitamin D           | very common deficiency            |
 * | Thyroid      | TSH                 | thyroid function                   |
 */
export const KEY_METRICS = [
  'Haemoglobin (Hb)',
  'CARDIO C-REACTIVE PROTEIN (HsCRP), SERUM',
  'CRP (C-Reactive Protein)-Quantitative',
  'HbA1c (Glycated Haemoglobin)',
  'HbA1c (Glycated Haemoglobin) (HPLC Method)',
  'LDL Cholesterol, Direct',
  'HDL Cholesterol',
  'Triglyceride',
  'SGPT (ALT), Serum',
  'Creatinine',
  'Uric Acid, Serum',
  'FERRITIN SERUM',
  'Vitamin D, 25 Hydroxy',
  'Thyroid Stimulating Hormone (TSH)',
  'TSH Ultra Sensitive',
]

/** One-liner "why it matters" for Overview / For your doctor widgets. */
export const METRIC_ONE_LINERS: Record<string, string> = {
  'Haemoglobin (Hb)': 'Anemia & oxygen capacity',
  'CARDIO C-REACTIVE PROTEIN (HsCRP), SERUM': 'Systemic inflammation & heart risk',
  'CRP (C-Reactive Protein)-Quantitative': 'Systemic inflammation & heart risk',
  'HbA1c (Glycated Haemoglobin)': '3-month blood sugar control',
  'HbA1c (Glycated Haemoglobin) (HPLC Method)': '3-month blood sugar control',
  'LDL Cholesterol, Direct': 'Strongest heart risk driver',
  'HDL Cholesterol': 'Protective cholesterol',
  'Triglyceride': 'Metabolic health',
  'SGPT (ALT), Serum': 'Liver inflammation / fatty liver',
  'Creatinine': 'Kidney function',
  'Uric Acid, Serum': 'Metabolic syndrome & gout',
  'FERRITIN SERUM': 'Iron stores',
  'Vitamin D, 25 Hydroxy': 'Very common deficiency',
  'Thyroid Stimulating Hormone (TSH)': 'Thyroid function',
  'TSH Ultra Sensitive': 'Thyroid function',
  // Needs attention – liver, kidney, blood, urine, lipids, thyroid, nutrition
  'Bilirubin, Direct': 'Liver / bile duct health',
  'Bilirubin, Total': 'Liver function & red cell turnover',
  'Bilirubin, Indirect': 'Liver & hemolysis',
  'Free Triiodothyronine (FT3)': 'Thyroid function',
  'Free Thyroxine (FT4)': 'Thyroid function',
  'Iron, Serum': 'Iron levels & anemia',
  'IRON, Serum': 'Iron levels & anemia',
  'Microalbumin Urine, Spot': 'Early kidney / diabetes kidney damage',
  'Pus Cells': 'Urinary tract / infection',
  'RDW-SD': 'Red cell size variation',
  'VLDL Cholesterol': 'Triglyceride-carrying particles',
  'SGOT (AST), Serum': 'Liver & muscle',
  'Gamma Glutamyl Transferase (GGT)': 'Liver / bile ducts',
  'GGT (Gamma Glutamyl Transferase)': 'Liver / bile ducts',
  'Albumin': 'Liver & nutrition',
  'Blood Urea Nitrogen (BUN)': 'Kidney & protein',
  'Urea, Blood': 'Kidney & protein',
  'Sodium, Serum': 'Electrolyte balance',
  'Potassium, Serum': 'Electrolyte & heart',
  'Vitamin B12 Level': 'Anemia & nerves',
  'R.B.C.': 'Blood in urine',
  'Epithelial Cells': 'Urine sediment',
}

export const UP_IS_GOOD = new Set([
  // Lipids – protective
  'HDL Cholesterol',
  'Apolipoprotein A1 (Apo A1)',
  // Blood / CBC – low = anemia/risk (all included)
  'Haemoglobin (Hb)',
  'TLC (Total Leucocyte Count)',
  'RBC Count',
  'Platelet Count',
  'Packed Cell Volume',
  'MCV',
  'MCH',
  'MCHC',
  'RDW-SD',
  'Erythrocyte Sedimentation Rate (ESR)',
  'Neutrophil',
  'Lymphocyte',
  'Eosinophils',
  'Monocytes',
  // Liver – low = concern
  'Albumin',
  'Protein, Total',
  'Globulin',
  'A/G Ratio',
  // Kidney / electrolytes – low = concern
  'Sodium, Serum',
  'Potassium, Serum',
  'Chloride',
  'Calcium, Serum',
  'Phosphorous',
  // Thyroid – low = hypothyroid
  'Free Triiodothyronine (FT3)',
  'Free Thyroxine (FT4)',
  // Vitamins & iron – higher within range = better
  'Vitamin D, 25 Hydroxy',
  'Vitamin B12 Level',
  'FERRITIN SERUM',
  'Iron, Serum',
  'IRON, Serum',
  'Total Iron Binding Capacity',
  'Total Iron Binding capacity',
  'Transferrin Saturation',
  // Other – absolute counts (low = risk)
  'Absolute Neutrophil Count',
  'Absolute Lymphocyte Count',
  'Absolute Eosinophil Count',
  'Absolute Monocyte Count',
  'Absolute Basophil Count',
])
