/**
 * Plain-language UX copy for the Overview.
 * Written for non-medical users; avoid jargon.
 */

/** Card titles for "Your Health Today" (map from score id) */
export const HEALTH_TODAY_LABELS: Record<string, string> = {
  'cardiovascular-risk': 'Heart Health',
  metabolic: 'Metabolism',
  deficiency: 'Nutrition & Deficiencies',
  'organ-health': 'Liver & Kidney Health',
}

/** Status line under the score (plain language) */
export function getHealthTodayStatus(result: { score: number; outOfRangeNames: string[] }): string {
  if (result.score === 100) return 'All markers in range'
  if (result.score >= 80) return 'Mostly in range'
  if (result.score >= 50) return 'Needs improvement'
  return 'Needs attention'
}

/** One-line summary for health today card (e.g. "2 markers need attention: Triglycerides and inflammation.") */
export function getHealthTodaySummary(result: { score: number; outOfRangeNames: string[] }): string {
  if (result.score === 100) return 'All key markers are within a healthy range.'
  if (result.outOfRangeNames.length === 0) return 'Some markers are outside the ideal range.'
  if (result.outOfRangeNames.length === 1) {
    return `1 marker needs attention: ${result.outOfRangeNames[0]}.`
  }
  const last = result.outOfRangeNames[result.outOfRangeNames.length - 1]
  const rest = result.outOfRangeNames.slice(0, -1)
  return `${result.outOfRangeNames.length} markers need attention: ${rest.join(', ')} and ${last}.`
}

/** Plain explanation for an out-of-range metric (for alert cards) */
export const ALERT_EXPLANATIONS: Record<string, string> = {
  'Triglyceride': 'High levels may increase heart disease risk. Diet and exercise often help.',
  'Triglycerides': 'High levels may increase heart disease risk. Diet and exercise often help.',
  'LDL Cholesterol, Direct': 'Main cholesterol linked to heart risk. Your doctor can advise on diet or medication.',
  'HDL Cholesterol': 'Protective cholesterol. Low levels can increase heart risk.',
  'CARDIO C-REACTIVE PROTEIN (HsCRP), SERUM': 'A sign of inflammation; high levels may relate to heart risk.',
  'CRP (C-Reactive Protein)-Quantitative': 'A sign of inflammation; high levels may relate to heart risk.',
  'SGPT (ALT), Serum': 'Liver enzyme; high levels can suggest liver stress or fatty liver.',
  'Creatinine': 'Kidney filter marker; high can mean the kidneys are working harder.',
  'Uric Acid, Serum': 'High levels are linked to gout and metabolic health.',
  'HbA1c (Glycated Haemoglobin)': 'Reflects average blood sugar over ~3 months. High suggests diabetes risk.',
  'HbA1c (Glycated Haemoglobin) (HPLC Method)': 'Reflects average blood sugar over ~3 months. High suggests diabetes risk.',
  'Vitamin D, 25 Hydroxy': 'Low vitamin D is common; supplements or sun can help.',
  'Vitamin B12 Level': 'Low B12 can cause tiredness and affect nerves; diet or supplements may help.',
  'FERRITIN SERUM': 'Reflects iron stores. Low can mean anemia; high can mean inflammation.',
  'Iron, Serum': 'Low iron can cause fatigue and anemia.',
  'IRON, Serum': 'Low iron can cause fatigue and anemia.',
  'Bilirubin, Direct': 'Related to liver and bile ducts. High may need follow-up.',
  'Bilirubin, Total': 'Related to liver and red blood cell turnover. High may need follow-up.',
  'Free Triiodothyronine (FT3)': 'Thyroid hormone. High or low may need thyroid evaluation.',
  'Microalbumin Urine, Spot': 'Can be an early sign of kidney or blood vessel changes.',
  'VLDL Cholesterol': 'Carries triglycerides; high often goes with high triglycerides.',
  'RDW-SD': 'Red cell size variation; often reviewed with other blood counts.',
  'Pus Cells': 'Can suggest infection or irritation in the urinary tract.',
}

/** "What helps" tips (short, actionable) */
export const WHAT_HELPS: Record<string, string[]> = {
  'Triglyceride': ['Reduce added sugar', 'Exercise regularly', 'Improve diet'],
  'Triglycerides': ['Reduce added sugar', 'Exercise regularly', 'Improve diet'],
  'LDL Cholesterol, Direct': ['Heart-healthy diet', 'Exercise', 'Discuss with doctor'],
  'SGPT (ALT), Serum': ['Limit alcohol', 'Healthy weight', 'Discuss with doctor'],
  'Creatinine': ['Stay hydrated', 'Discuss with doctor'],
  'Uric Acid, Serum': ['Limit alcohol & purines', 'Stay hydrated', 'Discuss with doctor'],
  'HbA1c (Glycated Haemoglobin)': ['Reduce sugar & refined carbs', 'Exercise', 'Discuss with doctor'],
  'HbA1c (Glycated Haemoglobin) (HPLC Method)': ['Reduce sugar & refined carbs', 'Exercise', 'Discuss with doctor'],
  'Vitamin D, 25 Hydroxy': ['Safe sun exposure', 'Vitamin D supplements', 'Discuss with doctor'],
  'Vitamin B12 Level': ['B12-rich foods or supplements', 'Discuss with doctor'],
  'FERRITIN SERUM': ['Iron-rich foods if low', 'Discuss with doctor'],
  'Iron, Serum': ['Iron-rich foods', 'Vitamin C with meals', 'Discuss with doctor'],
  'IRON, Serum': ['Iron-rich foods', 'Vitamin C with meals', 'Discuss with doctor'],
}

/** Short description for key trend cards (plain language) */
export const TREND_DESCRIPTIONS: Record<string, string> = {
  'HbA1c (Glycated Haemoglobin)': 'Average blood sugar over ~3 months',
  'HbA1c (Glycated Haemoglobin) (HPLC Method)': 'Average blood sugar over ~3 months',
  'LDL Cholesterol, Direct': 'Main cholesterol linked to heart risk',
  'HDL Cholesterol': 'Protective cholesterol for heart health',
  'Triglyceride': 'Blood fats linked to diet and metabolism',
  'SGPT (ALT), Serum': 'Liver enzyme; reflects liver health',
  'Creatinine': 'Kidney filter health',
  'Vitamin D, 25 Hydroxy': 'Vitamin D level; many people are low',
  'FERRITIN SERUM': 'Iron stores in the body',
}

/** Health Signals category labels (traffic-light section) */
export const HEALTH_SIGNALS_LABELS: Record<string, string> = {
  blood: 'Blood Health',
  cardiovascular: 'Heart Risk',
  liver: 'Liver Health',
  kidney: 'Kidney Health',
  metabolic: 'Metabolism',
  nutrition: 'Nutrition',
  thyroid: 'Thyroid',
  urine: 'Urine',
}

/** Tooltip copy for biomarkers (simple explanation) */
export const BIOMARKER_TOOLTIPS: Record<string, string> = {
  'Haemoglobin (Hb)': 'Carries oxygen in blood. Low can mean anemia.',
  'LDL Cholesterol, Direct': 'Often called "bad" cholesterol. High levels increase heart risk.',
  'HDL Cholesterol': 'Often called "good" cholesterol. Helps protect the heart.',
  'Triglyceride': 'A type of fat in blood. High levels can increase heart risk.',
  'HbA1c (Glycated Haemoglobin)': 'Shows average blood sugar over about 3 months.',
  'SGPT (ALT), Serum': 'Liver enzyme. High can indicate liver stress.',
  'Creatinine': 'Waste product; kidneys filter it. High can mean kidney strain.',
  'Vitamin D, 25 Hydroxy': 'Vitamin D level. Low is very common.',
  'FERRITIN SERUM': 'Stored iron. Low can mean anemia risk.',
  'Uric Acid, Serum': 'High levels are linked to gout and metabolism.',
}
