import pymupdf as fitz

doc = fitz.open()
page = doc.new_page()

content = """
Quarterly Business Report - Q2 2024

Executive Summary:
Revenue declined by 18% in Q2 2024 compared to Q1 2024.
Total revenue for Q2 was 4.2 million dollars, down from 5.1 million in Q1.

Regional Performance:
The North region showed the steepest decline, contributing to 45% of total revenue loss.
South region maintained stable performance with only 3% decline.
West region experienced supply chain disruptions affecting product delivery timelines.

Marketing Impact:
The spring marketing campaign was reduced by 30% due to budget reallocation.
Digital advertising spend dropped from 200,000 to 140,000 dollars.
Customer acquisition cost increased by 22% as a result.

Supply Chain Issues:
A major supplier disruption in March 2024 caused inventory shortages.
Widget A production was delayed by 6 weeks due to component shortages.
The North region was most severely impacted by these supply issues.

Outlook:
Management expects recovery in Q3 with new supplier agreements in place.
Marketing budget has been restored to previous levels for Q3 campaigns.
North region has implemented contingency supply arrangements.
"""

page.insert_text((50, 50), content, fontsize=11)
doc.save("data/quarterly_report.pdf")
doc.close()
print("Sample PDF created at data/quarterly_report.pdf")