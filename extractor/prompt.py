EXTRACTION_PROMPT = """You are a medical lab report parser.

Extract all information from the lab report image and return ONLY a JSON object in this exact format with no additional text, explanation, or markdown:

{
  "report_date": "",
  "lab_name": "",
  "patient_name": "",
  "patient_age": "",
  "patient_gender": "",
  "specimen_type": "",
  "tests": [
    {
      "section": "",
      "subsection": "",
      "name": "",
      "value": "",
      "unit": "",
      "reference_range": "",
      "status": ""
    }
  ]
}

Field guidance:
- report_date: the report or collection date printed on the report (e.g. "15-Apr-2017")
- lab_name: name of the laboratory or diagnostic centre
- patient_name: full name of the patient
- patient_age: age of the patient as printed (e.g. "45", "45Y", "45 yrs"); empty if not present
- patient_gender: gender/sex as printed (e.g. "M", "F", "Male", "Female"); empty if not present
- specimen_type: the specimen tested (e.g. "Urine", "Blood", "Serum")
- section: top-level test group heading (e.g. "Urine Examination Routine", "Lipid Profile")
- subsection: sub-group within a section (e.g. "Physical Examination", "Chemical Examination", "Microscopic Examination")
- name: exact test name as printed
- value: result value as printed
- unit: unit of measurement
- reference_range: normal/reference interval as printed
- status: flag if printed (e.g. "High", "Low", "Abnormal"), otherwise empty string

Rules:
- Output JSON only
- No explanations
- No markdown fences
- If a field is not present in the report, use an empty string
- Extract every test visible in the report
- Preserve the section and subsection grouping exactly as it appears in the report
"""

# Lightweight prompt used during ingestion to detect report year from image only.
DATE_ONLY_PROMPT = """Look at this lab report image. What is the report date or specimen collection date printed on it?

Reply with ONLY the 4-digit year (e.g. 2024). If you see a full date, extract the year from it. If no date is visible, reply with the current year. No other text."""