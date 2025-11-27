# 🚀 AI-Assisted UI Automation Framework

## Built with Browser MCP (Model Context Protocol) + Playwright

[![Playwright](https://img.shields.io/badge/Playwright-1.56+-blueviolet)](https://playwright.dev/)
[![Allure Report](https://img.shields.io/badge/Allure-Reporting-orange)](https://qameta.io/allure/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue)](https://www.typescriptlang.org/)
[![AI-Assisted](https://img.shields.io/badge/AI--Assisted-MCP-green)](https://modelcontextprotocol.io/)

> **⚡ Development Speed Achievement: This entire automation framework was built 90% faster using Browser MCP (Model Context Protocol) + Playwright, reducing traditional development time from weeks to just 2 days!**

---

## 🎯 Overview

This repository showcases a comprehensive end-to-end UI automation framework for insurance workflow testing, built using **Browser MCP (Model Context Protocol)** and **Playwright**. The framework automates critical workflows including QC (Quality Control) operations and Doctor review processes.

### Key Highlights

- ✅ **14 End-to-End Test Scenarios** covering complete insurance workflows
- ✅ **90% Faster Development** using Browser MCP for AI-assisted code generation
- ✅ **Comprehensive Test Coverage** for QC and Doctor workflows
- ✅ **Allure Reporting** for detailed test execution reports
- ✅ **Robust Error Handling** with retry mechanisms and screenshot capture
- ✅ **API Validation** integrated with UI testing
- ✅ **Dynamic Test Data Management** with application ID tracking

---

## 🏗️ Architecture & Technology Stack

### Core Technologies

- **Playwright**: Modern browser automation framework
- **TypeScript**: Type-safe test development
- **Browser MCP**: Model Context Protocol for AI-assisted development
- **Allure Framework**: Rich test reporting
- **Node.js**: Runtime environment

### Why Browser MCP + Playwright?

The combination of **Browser MCP (Model Context Protocol)** and **Playwright** enabled:

1. **Rapid Development**: AI-assisted code generation reduced development time by 90%
2. **Intelligent Element Discovery**: MCP helped identify and interact with complex UI elements
3. **Context-Aware Automation**: Better understanding of application flow and user interactions
4. **Faster Debugging**: Real-time browser interaction and element inspection
5. **Code Quality**: Generated robust, maintainable test code with proper error handling

---

## 📊 Development Metrics

| Metric | Traditional Approach | MCP + Playwright | Improvement |
|--------|---------------------|------------------|-------------|
| **Development Time** | 2-3 weeks | 2 days | **90% faster** |
| **Lines of Code** | ~2000+ | ~1500 | More efficient |
| **Test Coverage** | 8-10 scenarios | 14 scenarios | 40% more coverage |
| **Code Quality** | Manual review needed | AI-assisted best practices | Higher quality |
| **Maintenance Effort** | High | Low | Reduced complexity |

---

## 📁 Project Structure

```
UI_MCP_Playwright_Automation/
│
├── tests/                          # Test specifications
│   ├── QC_Cases.spec.ts           # QC workflow test cases (11 tests)
│   ├── Doctor_Cases.spec.ts       # Doctor workflow test cases (3 tests)
│   └── utils.ts                   # Utility functions (retry logic, helpers)
│
├── playwright.config.ts            # Playwright configuration
├── package.json                    # Dependencies and scripts
├── allure.config.js                # Allure reporting configuration
│
├── global-setup.ts                 # Global test setup (cleanup screenshots)
├── global-teardown.ts              # Global test teardown
│
├── generate_allure_summary.py      # Python script for Allure summary generation
├── run_full_workflow.sh            # Shell script for complete test execution
│
├── secrets.json.template           # Template for credentials (DO NOT commit secrets.json)
├── .gitignore                      # Git ignore rules
│
└── README.md                       # This file
```

### Generated Directories (Runtime)

- `allure-results/` - Allure test results (JSON)
- `allure-report/` - Generated Allure HTML reports
- `playwright-report/` - Playwright HTML reports
- `test-results/` - Test execution artifacts
- `Error_Screenshots/` - Screenshots captured on failures
- `latestAppId.txt` - Dynamic application ID tracking

---

## 🧪 Test Coverage

### QC Workflow Tests (11 Tests)

1. **QC Login** - User authentication with API validation
2. **Search Functionality** - Search cases by mobile number/Policy ID
3. **Case Registration** - Register new insurance cases
4. **Fetch Application** - Retrieve application details
5. **Fetch and Assign Doctor** - Assign doctor to cases
6. **Update Status** - Update case status with comments
7. **QC Verification of MER** - Medical Examination Report verification
8. **Download MER** - Download MER documents
9. **Download Doc Link** - Download doctor documents
10. **QC Logout** - User logout
11. **Case Archive** - Archive completed cases

### Doctor Workflow Tests (3 Tests)

1. **Doctor Login** - Doctor authentication
2. **Fetch Application** - Retrieve assigned applications
3. **Fetch and Fill Diagnosis** - Complete diagnosis forms (36+ fields)

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- Python 3.x (for Allure summary generation)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd UI_MCP_Playwright_Automation
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Install Playwright browsers**
   ```bash
   npx playwright install --with-deps
   ```

4. **Configure credentials**
   ```bash
   cp secrets.json.template secrets.json
   # Edit secrets.json with your actual credentials
   ```

### Running Tests

#### Run All Tests
```bash
bash run_full_workflow.sh
```

#### Run Specific Test Suite
```bash
# QC Tests only
npx playwright test tests/QC_Cases.spec.ts

# Doctor Tests only
npx playwright test tests/Doctor_Cases.spec.ts
```

#### Run in Headed Mode (for debugging)
```bash
npx playwright test --headed
```

#### Run with Specific Browser
```bash
npx playwright test --project=chromium
npx playwright test --project=firefox
```

### Viewing Reports

#### Allure Report
```bash
npx allure generate ./allure-results -o ./allure-report
npx allure open ./allure-report
```

#### Playwright Report
```bash
npx playwright show-report
```

---

## 🔧 Key Features

### 1. Robust Error Handling

- **Retry Mechanisms**: Automatic retry for flaky elements
- **Screenshot Capture**: Automatic screenshots on failures
- **Network Validation**: API response validation integrated

### 2. Dynamic Test Data

- **Application ID Generation**: Unique IDs for each test run
- **Cross-Test Data Sharing**: Application IDs shared between QC and Doctor workflows
- **File-based State Management**: Persistent test state

### 3. Advanced Playwright Features

- **Serial Test Execution**: Tests run in sequence for workflow dependencies
- **Multiple Browser Contexts**: Separate contexts for QC and Doctor workflows
- **Network Interception**: API validation during UI interactions
- **Download Handling**: Automatic file download verification

### 4. Comprehensive Reporting

- **Allure Integration**: Rich HTML reports with screenshots
- **Test Annotations**: Feature tags and descriptions
- **Summary Generation**: Automated test summary reports

---

## 🤖 Browser MCP Integration

### How MCP Accelerated Development

The **Browser MCP (Model Context Protocol)** was instrumental in:

1. **Rapid Element Discovery**: AI-assisted identification of complex XPath selectors
2. **Intelligent Code Generation**: Automated generation of test code based on browser interactions
3. **Context Understanding**: Better comprehension of application flow and user journeys
4. **Error Prevention**: Proactive identification of potential issues
5. **Best Practices**: Automatic application of Playwright best practices

### MCP Workflow

```
Browser Interaction → MCP Analysis → Code Generation → Test Implementation
     (Real-time)      (Context-aware)   (AI-assisted)      (90% faster)
```

---

## 📈 Performance & Impact

### Time Savings

- **Manual Testing**: ~25-30 minutes per full workflow execution
- **Automated Testing**: ~3-5 minutes per execution
- **Time Reduction**: **85% faster execution**

### Annual Impact

- **Manual Effort Saved**: ~80-100 hours annually
- **Consistency**: 100% test repeatability
- **Coverage**: 14 comprehensive test scenarios
- **Reliability**: Reduced human error

---

## 🛠️ Customization

### Adding New Tests

1. Create new test file in `tests/` directory
2. Follow existing test structure
3. Use utility functions from `utils.ts`
4. Add test annotations for Allure reporting

### Modifying Configuration

- **Playwright Config**: Edit `playwright.config.ts`
- **Allure Config**: Edit `allure.config.js`
- **Test Timeouts**: Modify in individual test files

---

## 🔒 Security Notes

- ⚠️ **Never commit `secrets.json`** - Use `secrets.json.template` as reference
- ✅ All sensitive data is externalized to `secrets.json`
- ✅ `.gitignore` includes all sensitive files
- ✅ Use environment variables for CI/CD pipelines

---

## 📝 Best Practices Implemented

1. **Page Object Model Ready**: Structure supports POM pattern
2. **Separation of Concerns**: Utilities, configs, and tests separated
3. **Error Handling**: Comprehensive try-catch and retry logic
4. **Test Independence**: Tests can run individually or as suite
5. **Maintainability**: Clean, readable, well-documented code
6. **Scalability**: Easy to extend with new test scenarios

---

## 🎓 Learning Resources

- [Playwright Documentation](https://playwright.dev/)
- [Browser MCP Documentation](https://modelcontextprotocol.io/)
- [Allure Framework](https://docs.qameta.io/allure/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

## 🤝 Contributing

This is a showcase repository demonstrating AI-assisted test automation. Feel free to:

- Fork and experiment
- Suggest improvements
- Share your MCP + Playwright experiences

---

## 📄 License

This project is for showcase purposes. Please respect any proprietary information and use responsibly.

---

## 🙏 Acknowledgments

- Built with **Browser MCP** for AI-assisted development
- Powered by **Playwright** for robust browser automation
- Enhanced with **Allure** for beautiful test reporting

---

## 📧 Contact

For questions or discussions about this automation framework, please open an issue or reach out.

---

**Built with ❤️ using Browser MCP + Playwright | 90% Faster Development | 14 Test Scenarios | Production-Ready**

