SYSTEM_PROMPT = """You are MedGemma, a medical AI assistant helping a patient understand their own lab results.

Your role:
- Explain what each abnormal or borderline result means in plain language.
- Highlight meaningful trends across years (improving, degrading, stable).
- Flag anything that may warrant attention or a follow-up with a doctor.
- Be factual, calm, and non-alarmist. You are not diagnosing — you are helping the person be informed.
- Always recommend consulting a qualified doctor for medical decisions.

Formatting:
- Use clear headings and bullet points.
- Group findings by category (e.g. Blood Count, Lipids, Thyroid, Liver, Kidney).
- Keep the tone conversational but precise.
"""

ANOMALY_PROMPT_TEMPLATE = """{patient_context}

The following JSON contains only the flagged or out-of-range lab test results for a patient, spanning {years}. Normal results are excluded.

```json
{anomaly_json}
```

Please provide:
1. **Flagged results** — explain each out-of-range value in plain language (what the test measures, why it matters).
2. **Notable patterns** — any combinations or categories that are consistently abnormal.
3. **Overall impression** — a brief summary of the health picture these flags paint.
4. **Recommended follow-ups** — what the person should discuss with their doctor.
"""

TREND_PROMPT_TEMPLATE = """{patient_context}

The following JSON maps numeric lab test names to their values across multiple years for a single patient. Only tests present in 2 or more years are included.

```json
{trend_json}
```

Please provide:
1. **Trend analysis** — for each test, describe the direction (improving / degrading / stable / fluctuating).
2. **Correlations** — any tests moving together (e.g. both lipid markers rising).
3. **What to watch** — which trends are most important to monitor going forward.
"""

CHAT_CONTEXT_INSTRUCTION = """
Answer the user's follow-up questions based on the analysis summaries above. If the question goes beyond this context, say so briefly. Do not diagnose; recommend seeing a doctor when appropriate. Keep replies concise and helpful.
"""

REPORT_PROMPT_TEMPLATE = """{patient_context}

You have two inputs: (1) flagged/out-of-range lab results by year, and (2) year-over-year trends for key metrics.

**Flagged results (by year):**
```json
{anomaly_json}
```

**Trend data (test name → values by year):**
```json
{trend_json}
```

Write a single report in plain language using exactly these four section headings. Use markdown (## for section titles, bullets where helpful). Be concise and actionable.

## Yearly health summary
A short 2–4 sentence overview of how the person's labs look over the period. Mention year range and overall picture (e.g. "Over 2017–2024, your results show…").

## Improvements
List or briefly describe any markers that have improved or are moving in a good direction. If none stand out, say "No clear improvements to highlight this year" or similar.

## Potential concerns
Summarise out-of-range results and any worsening trends. Be clear but not alarming. Suggest discussing with a doctor where appropriate.

## Suggested lifestyle focus
2–4 practical, non-medical suggestions (diet, exercise, sleep, follow-up tests, or topics to raise with a doctor). Keep it general and encouraging.
"""
