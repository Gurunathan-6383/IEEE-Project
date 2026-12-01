# Final 2026 Base Paper Audit — IEEE Projects Madurai

**Date**: 2026-11-30  
**Database**: `ieee_projects_madurai_new` (no reset, no destructive changes)  
**Scope**: All active projects (`status=1`)

## Summary

| Metric | Count |
|---|---:|
| Total active projects | 283 |
| Verified genuine 2026 base papers | 208 |
| Remaining pending projects | 75 |
| Verified non-2026 year (must be 0) | 0 |
| Verified missing DOI/source (must be 0) | 0 |
| Duplicate verified 2026 DOI assignments | 0 |

## Strict rule compliance

- Only projects with `base_paper_verified=1`, `base_paper_year='2026'`, and real DOI/URL are counted as verified.
- No 2025/older papers marked verified.
- No fabricated authors/journals/DOIs/years/abstracts/URLs added.
- Already-compliant records were skipped by the matcher; existing verified records preserved.
- Project IDs, students, orders, payments, reviews, admin data, and relationships preserved.

## Domain-wise completion

| Catalogue | Domain | Total | Verified 2026 | Pending | Status |
|---|---|---:|---:|---:|---|
| Engineering | Civil | 10 | 10 | 0 | Complete |
| Engineering | CSE / IT | 103 | 103 | 0 | Complete |
| Engineering | Cybersecurity | 10 | 10 | 0 | Complete |
| Engineering | ECE | 10 | 10 | 0 | Complete |
| Engineering | EEE | 10 | 10 | 0 | Complete |
| Engineering | Mechanical | 10 | 10 | 0 | Complete |
| Arts & Science | Artificial Intelligence | 10 | 0 | 10 | Pending |
| Arts & Science | Business Administration / Management | 10 | 0 | 10 | Pending |
| Arts & Science | Chemistry | 10 | 0 | 10 | Pending |
| Arts & Science | Commerce & Finance | 10 | 10 | 0 | Complete |
| Arts & Science | Computer Applications (BCA / MCA) | 10 | 10 | 0 | Complete |
| Arts & Science | Computer Science | 10 | 10 | 0 | Complete |
| Arts & Science | Data Science | 10 | 10 | 0 | Complete |
| Arts & Science | Economics | 10 | 0 | 10 | Pending |
| Arts & Science | English / Language Studies | 10 | 0 | 10 | Pending |
| Arts & Science | Information Technology | 10 | 0 | 10 | Pending |
| Arts & Science | Mathematics | 10 | 10 | 0 | Complete |
| Arts & Science | Physics | 10 | 5 | 5 | Pending |
| Arts & Science | Statistics | 10 | 0 | 10 | Pending |

## Pending projects (not verified)

Reason: **Automated verification not completed** — OpenAlex/Crossref rate limits (HTTP 429) and/or no suitable relevant genuine 2026 paper match found within strict relevance/duplicate checks during automated batches. No fake metadata assigned; projects remain unverified.

### Arts & Science — Artificial Intelligence (10)
- 635 `AS_AI_01` — AI-Powered Resume Screening and Candidate Ranking System
- 636 `AS_AI_02` — Intelligent Fake News Detection Using Natural Language Processing
- 637 `AS_AI_03` — AI-Based Crop Disease Detection from Leaf Images
- 638 `AS_AI_04` — Voice-Enabled Virtual Assistant for Student Services
- 639 `AS_AI_05` — Predictive Student Performance Analysis Using Machine Learning
- 640 `AS_AI_06` — AI Chatbot for Mental Health Support and Resource Guidance
- 641 `AS_AI_07` — Image Caption Generation Using Deep Learning
- 642 `AS_AI_08` — AI-Based Traffic Sign Recognition for Driver Assistance
- 643 `AS_AI_09` — Sentiment Analysis System for Product Reviews
- 644 `AS_AI_10` — AI-Powered Document Summarization and Keyword Extraction Tool

### Arts & Science — Business Administration / Management (10)
- 665 `AS_BA_01` — Employee Performance Evaluation and HR Analytics System
- 666 `AS_BA_02` — Customer Feedback Analysis and Business Improvement Dashboard
- 667 `AS_BA_03` — Project Task Management and Team Collaboration Platform
- 668 `AS_BA_04` — Supply Chain Inventory Optimization System
- 669 `AS_BA_05` — Digital Marketing Campaign Performance Analytics Tool
- 670 `AS_BA_06` — Business Process Workflow Automation System
- 671 `AS_BA_07` — CRM-Based Lead Management and Sales Tracking Platform
- 672 `AS_BA_08` — Employee Leave and Attendance Management System
- 673 `AS_BA_09` — Startup Business Plan Evaluation and Risk Assessment Tool
- 674 `AS_BA_10` — Customer Segmentation System for Targeted Marketing

### Arts & Science — Chemistry (10)
- 705 `AS_CHEM_01` — Chemical Inventory and Laboratory Safety Management System
- 706 `AS_CHEM_02` — Virtual Chemistry Lab Experiment Simulation Platform
- 707 `AS_CHEM_03` — Water Quality Analysis and Chemical Parameter Monitoring System
- 708 `AS_CHEM_04` — Molecular Structure Visualization and Learning Tool
- 709 `AS_CHEM_05` — Chemical Reaction Rate Prediction Using Data Analysis
- 710 `AS_CHEM_06` — Pharmaceutical Compound Data Management System
- 711 `AS_CHEM_07` — Smart Lab Equipment Tracking and Maintenance System
- 712 `AS_CHEM_08` — Environmental Pollution Chemical Analysis Dashboard
- 713 `AS_CHEM_09` — Periodic Table Learning and Compound Explorer Application
- 714 `AS_CHEM_10` — Chemical Waste Management and Compliance Tracking System

### Arts & Science — Economics (10)
- 715 `AS_ECO_01` — Inflation Trend Analysis and Visualization Dashboard
- 716 `AS_ECO_02` — GDP and Economic Indicator Forecasting System
- 717 `AS_ECO_03` — Household Expense Impact Analysis Tool
- 718 `AS_ECO_04` — Agricultural Market Price Prediction System
- 719 `AS_ECO_05` — Unemployment Data Analysis and Policy Insight Platform
- 720 `AS_ECO_06` — Microfinance Loan Impact Assessment System
- 721 `AS_ECO_07` — Stock and Commodity Market Correlation Analysis Tool
- 722 `AS_ECO_08` — Public Budget Allocation Analysis Dashboard
- 723 `AS_ECO_09` — E-Commerce Pricing and Demand Elasticity Analysis System
- 724 `AS_ECO_10` — Economic Survey Data Collection and Analysis Platform

### Arts & Science — English / Language Studies (10)
- 725 `AS_ENG_01` — AI-Based Grammar Correction and Writing Assistant
- 726 `AS_ENG_02` — English Vocabulary Learning Platform with Adaptive Quizzes
- 727 `AS_ENG_03` — Speech-to-Text Language Practice and Pronunciation Tool
- 728 `AS_ENG_04` — Automated Essay Scoring and Feedback System
- 729 `AS_ENG_05` — Digital Language Lab Management System
- 730 `AS_ENG_06` — Plagiarism Detection Tool for Academic Writing
- 731 `AS_ENG_07` — Reading Comprehension Assessment Platform
- 732 `AS_ENG_08` — Multilingual Translation and Language Learning Assistant
- 733 `AS_ENG_09` — Literature Analysis and Text Visualization Tool
- 734 `AS_ENG_10` — Online English Communication Skill Assessment System

### Arts & Science — Information Technology (10)
- 615 `AS_IT_01` — IT Asset Management System with QR Code Tracking
- 616 `AS_IT_02` — Network Intrusion Detection Dashboard Using Machine Learning
- 617 `AS_IT_03` — Cloud Helpdesk Ticketing System with SLA Monitoring
- 618 `AS_IT_04` — Secure Employee Onboarding and Access Management Portal
- 619 `AS_IT_05` — IT Infrastructure Monitoring System with Alert Notifications
- 620 `AS_IT_06` — Data Backup and Disaster Recovery Management Platform
- 621 `AS_IT_07` — Web-Based Vulnerability Assessment Reporting Tool
- 622 `AS_IT_08` — Automated Software License Compliance Management System
- 623 `AS_IT_09` — Service Request Automation Using Workflow Management
- 624 `AS_IT_10` — Remote Device Management System for Educational Institutions

### Arts & Science — Physics (5)
- 697 `AS_PHY_03` — Optics Experiment Simulation and Visualization Tool
- 698 `AS_PHY_04` — IoT-Based Weather Monitoring and Physics Data Logger
- 700 `AS_PHY_06` — Electric Circuit Analysis and Simulation Tool
- 703 `AS_PHY_09` — Quantum Concepts Learning Visualization Platform
- 704 `AS_PHY_10` — Physics Formula Calculator and Experiment Assistant

### Arts & Science — Statistics (10)
- 685 `AS_STAT_01` — Survey Data Analysis and Visualization Dashboard
- 686 `AS_STAT_02` — Statistical Quality Control Monitoring System
- 687 `AS_STAT_03` — Predictive Analytics System Using Regression Models
- 688 `AS_STAT_04` — Public Health Data Statistical Analysis Platform
- 689 `AS_STAT_05` — Sports Performance Analysis Using Statistical Methods
- 690 `AS_STAT_06` — Customer Satisfaction Survey Analysis Tool
- 691 `AS_STAT_07` — Time Series Forecasting for Business Demand Planning
- 692 `AS_STAT_08` — Statistical Sampling and Hypothesis Testing Learning Tool
- 693 `AS_STAT_09` — Election Data Analysis and Prediction Dashboard
- 694 `AS_STAT_10` — Agricultural Yield Analysis Using Statistical Modeling

## Issues observed

| Issue | Count | Notes |
|---|---:|---|
| Failed verification (automated, pending) | 75 | Not marked verified; no fake metadata |
| Missing DOI/source on verified records | 0 | Sanity check passed |
| Duplicate 2026 DOI assignments | 0 | Sanity check passed |
| Relevance/duplicate guard rejections | recorded in batch reports | Script enforces relevance and duplicate DOI/URL prevention |
| API rate-limit/fetch failures | observed | OpenAlex HTTP 429 during batches; Crossref fallback added; retries/backoff used |

## Frontend/admin safeguards

- `frontend/src/components/BasePaperModal.jsx`: shows verified 2026 paper only when verified+year=2026+real DOI/URL; no "Unverified"/"Search Related Research Papers"/"assignment in progress" forbidden placeholders. Unverified records show neutral metadata message.
- `backend/routes/admin.js`: rejects base paper year other than `2026`.
- `frontend/src/data/fallback.js` regenerated; frontend production build passed.

## Recommended completion steps

1. Run matcher in small batches with delays (no overlap): `cd backend && node scripts/strict-2026-basepapers.js --limit=5`
2. For remaining failures, manually assign genuine 2026 papers in Admin; retitle/update content only when a verified 2026 paper is genuinely relevant and IDs/orders are preserved.
3. Re-run audit queries, regenerate fallback, rebuild frontend, and smoke-test catalogues/details/abstract/base paper/purchase/admin flows.
