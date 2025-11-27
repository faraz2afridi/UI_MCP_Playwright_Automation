#!/bin/bash

# Clean up previous results at the start
rm -rf ./allure-results/*
rm -f ./latestAppId.txt

# 1. Run QC tests 1 to 6 + Logout in the first Chrome instance
echo "Running QC tests 1 to 6 and Logout..."
npx playwright test tests/QC_Cases.spec.ts --project=chromium --grep "QC Login|Search functionality using mobile number|Case Registration|Fetch Application|Fetch and Assign Doctor|Update Status|QC Logout"

# 2. Run all Doctor workflow tests in a second Chrome instance
echo "Running Doctor workflow tests..."
npx playwright test tests/Doctor_Cases.spec.ts --project=chromium 

# 3. Spin up a new instance and run Login, Fetch Application, QC Verification of MER, Download MER, Download Doc link, and Logout
echo "Running Login, Fetch Application, QC Verification of MER, Download MER, Download Doc link, and Logout in a new instance..."
npx playwright test tests/QC_Cases.spec.ts --project=chromium --grep "QC Login|Fetch Application|QC Verification of MER - Approved|Download MER|Download Doc link|QC Logout|Case Archive"

echo "All steps completed!"

echo "Generating Allure report..."
npx allure generate ./allure-results -o ./allure-report

# Generate Allure summary .txt before cleaning up allure-results
echo "Generating Allure summary .txt..."
python3 generate_allure_summary.py

# Cleanup Allure results after report generation (optional)
echo "Cleaning up Allure results directory..."
rm -rf ./allure-results/*

# Cleanup Allure report after opening (optional)
echo "Cleaning up Allure report directory..."
rm -rf ./allure-report/*

