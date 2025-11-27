import os
import json
from collections import Counter, defaultdict
from datetime import datetime

ALLURE_RESULTS_DIR = './allure-results'
OUTPUT_FILE = './test-results/allure_summary.txt'

desired_order = [
    "QC Login",
    "Search functionality using mobile number",
    "Case Registration",
    "Fetch Application",
    "Fetch and Assign Doctor",
    "Update Status",
    "QC Logout",
    "Doctor Login",
    "Fetch application",
    "Fetch and fill Diagnosis",
    "QC Login",
    "Fetch Application",
    "QC Verification of MER - Approved",
    "Download MER",
    "Download Doc link",
    "QC Logout",
    "Case Archive"
]

def main():
    test_cases = []
    for file in os.listdir(ALLURE_RESULTS_DIR):
        if file.endswith('.json'):
            path = os.path.join(ALLURE_RESULTS_DIR, file)
            with open(path, 'r', encoding='utf-8') as f:
                try:
                    data = json.load(f)
                except Exception:
                    continue
                if data.get('status') and data.get('name'):
                    test_cases.append({
                        'name': data['name'],
                        'status': data['status']
                    })

    # Map test names to their test case(s) (to handle duplicates)
    test_case_map = defaultdict(list)
    for tc in test_cases:
        test_case_map[tc['name']].append(tc)

    # Track which test names have been output and their status
    output_names = set()
    unique_test_cases = []

    # Output in desired order first, only first occurrence
    for name in desired_order:
        for tc in test_case_map.get(name, []):
            if tc['name'] not in output_names:
                unique_test_cases.append(tc)
                output_names.add(tc['name'])
                break  # Only first occurrence
    # Output any remaining test cases not in desired_order, only first occurrence
    for tc in test_cases:
        if tc['name'] not in output_names:
            unique_test_cases.append(tc)
            output_names.add(tc['name'])

    # Now count only unique test cases
    status_counter = Counter(tc['status'] for tc in unique_test_cases)
    total = len(unique_test_cases)
    passed = status_counter.get('passed', 0)
    failed = status_counter.get('failed', 0)
    skipped = status_counter.get('skipped', 0)

    run_date = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    with open(OUTPUT_FILE, 'w', encoding='utf-8') as out:
        out.write(f"Allure Test Run Summary\n")
        out.write(f"======================\n")
        out.write(f"Date: {run_date}\n")
        out.write(f"Total tests: {total}\n")
        out.write(f"Passed: {passed}\n")
        out.write(f"Failed: {failed}\n")
        out.write(f"Skipped: {skipped}\n\n")
        out.write(f"Test Cases:\n")
        for idx, tc in enumerate(unique_test_cases, 1):
            out.write(f"{idx}. {tc['name']}\n   Status: {tc['status']}\n\n")

if __name__ == '__main__':
    main()

