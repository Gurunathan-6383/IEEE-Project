// Curated, department-specific IEEE project catalogue.
// Each entry is a genuine project for its department and domain. Existing IDs are preserved;
// this catalogue only supplies verified title/technology/content-blueprint corrections.

const CATALOG = {
  'CSE / IT|Artificial Intelligence': {
    context: 'online news verification and academic support services',
    approach: 'artificial intelligence with natural language processing',
    projects: [
      ['AI-Based Fake News Detection System', 'Python, TensorFlow, NLTK, Flask'],
      ['AI-Powered Student Performance Prediction', 'Python, Scikit-learn, Pandas, Flask'],
      ['Smart Campus Resource Allocation using AI', 'Python, OR-Tools, React, MySQL'],
      ['AI-Based Virtual Teaching Assistant', 'Python, Rasa, Flask, React'],
    ],
  },
  'CSE / IT|Machine Learning': {
    context: 'crop health, water testing, hospital records, library services and financial fraud alerts',
    approach: 'supervised machine learning with explainable model evaluation',
    projects: [
      ['AI Powered Crop Disease Detection', 'Python, TensorFlow, Django'],
      ['Water Quality Prediction using Machine Learning', 'Python, Scikit-learn, Pandas, Flask'],
      ['Hospital Readmission Risk Prediction using ML', 'Python, Scikit-learn, Flask, MySQL'],
      ['Community Library Book Recommendation Engine', 'Python, Scikit-learn, Flask, MySQL'],
      ['Financial Fraud Alert Dashboard', 'Python, Pandas, Flask'],
    ],
  },
  'CSE / IT|Deep Learning': {
    context: 'medical imaging, handwriting, energy load and pedestrian safety',
    approach: 'convolutional and recurrent deep learning models',
    projects: [
      ['Brain Tumor Detection using Deep Learning', 'Python, Keras, TensorFlow'],
      ['Handwritten Character Recognition using CNN', 'Python, TensorFlow, Keras, OpenCV'],
      ['Renewable Energy Load Forecasting using LSTM', 'Python, TensorFlow, Keras, Pandas'],
      ['Pedestrian Crossing Intent Prediction using Deep Learning', 'Python, PyTorch, OpenCV, Flask'],
    ],
  },
  'CSE / IT|Data Science': {
    context: 'power distribution, social media, clinical trials and building energy',
    approach: 'data exploration, statistical analysis and visual dashboards',
    projects: [
      ['Power Distribution Fault Analytics Dashboard', 'Python, Pandas, Power BI, MySQL'],
      ['Social Media Sentiment Analytics Dashboard', 'Python, NLTK, Plotly, Flask'],
      ['Clinical Trial Data Analytics Dashboard', 'Python, Pandas, Plotly, MySQL'],
      ['Building Energy Consumption Analytics Dashboard', 'Python, Pandas, Power BI, MySQL'],
    ],
  },
  'CSE / IT|Web Development': {
    context: 'libraries, transport kiosks, disaster relief, supply chains, management portals and municipal services',
    approach: 'full-stack web development with role-based workflows',
    projects: [
      ['Online Library Management System', 'React, Node.js, MySQL'],
      ['Digital Library Search Portal', 'React, Node.js, Elasticsearch'],
      ['Smart Public Transport Information Kiosk', 'React, Node.js, MySQL'],
      ['Disaster Relief Resource Coordinator', 'React, Node.js, MySQL'],
      ['Food Supply Chain Traceability Portal', 'React, Node.js, MySQL'],
      ['Inventory Control Management Portal', 'React, Node.js, MySQL'],
      ['Telemedicine Appointment Management Portal', 'React, Node.js, MySQL'],
      ['Sports Academy Membership Portal', 'React, Node.js, MySQL'],
      ['Waste Collection Route Management Portal', 'React, Node.js, MySQL'],
      ['Agricultural Supply Chain Tracking Portal', 'React, Node.js, MySQL'],
      ['Emergency Response Coordination Portal', 'React, Node.js, Socket.io'],
      ['Municipal Services Grievance Portal', 'React, Node.js, MySQL'],
    ],
  },
  'CSE / IT|Cyber Security': {
    context: 'cloud storage, identity management and document integrity',
    approach: 'secure application development with encryption and access control',
    projects: [
      ['Secure Cloud File Sharing Platform', 'React, Node.js, AES-256, MySQL'],
      ['OAuth-Based Single Sign-On Portal', 'Node.js, JWT, OAuth2, React'],
      ['Blockchain-Based Document Integrity Verifier', 'Solidity, Web3.js, React'],
      ['Security Awareness Training Portal', 'React, Node.js, MySQL'],
    ],
  },
  'CSE / IT|Cloud Computing': {
    context: 'file storage, deployment pipelines, backup and log aggregation',
    approach: 'cloud infrastructure with containerization and automation',
    projects: [
      ['Distributed Cloud File Storage', 'AWS S3, Node.js, React'],
      ['Auto-Scaling Deployment Pipeline for Web Apps', 'Docker, Kubernetes, AWS, GitHub Actions'],
      ['Cloud-Based Backup and Recovery Platform', 'AWS S3, Node.js, React'],
      ['Multi-Region Log Aggregation Dashboard', 'ELK Stack, Docker, React'],
    ],
  },
  'CSE / IT|IoT': {
    context: 'traffic, solar plants, irrigation, warehouses, smart homes and disaster warning systems',
    approach: 'IoT telemetry with sensor gateways and live dashboards',
    projects: [
      ['Smart Traffic Management System', 'IoT, Arduino, Python, React'],
      ['Solar Plant Performance Dashboard', 'React, Node.js, InfluxDB'],
      ['Smart Irrigation Advisory System', 'ESP32, Python, React, MQTT'],
      ['Warehouse Asset Tracking using IoT and RFID', 'ESP32, RFID, MQTT, React'],
      ['Smart Home Energy Dashboard using IoT', 'ESP32, MQTT, InfluxDB, React'],
      ['Disaster Early Warning Dashboard using Sensor IoT', 'Raspberry Pi, MQTT, Python, React'],
    ],
  },
  'CSE / IT|Blockchain': {
    context: 'certificates, voting, supply chains and health record access',
    approach: 'distributed ledger design with smart contracts',
    projects: [
      ['Blockchain Certificate Verification', 'Solidity, Ethereum, React'],
      ['Blockchain-Based Secure Voting System', 'Solidity, Ethereum, Web3.js, React'],
      ['Supply Chain Provenance Ledger', 'Hyperledger Fabric, Node.js, React'],
      ['Blockchain-Based Health Record Access Log', 'Solidity, IPFS, React'],
    ],
  },
  'CSE / IT|NLP': {
    context: 'social posts, crop advisory, fake reviews, legal documents and customer support',
    approach: 'natural language processing with transformer and intent models',
    projects: [
      ['Social Media Sentiment Analysis', 'Python, NLTK, Pandas'],
      ['AI-Based Crop Advisory Chatbot', 'Python, Rasa, Flask'],
      ['AI-Based Fake Review Detection', 'Python, NLTK, Scikit-learn, Flask'],
      ['Legal Document Summarization using Transformers', 'Python, Hugging Face, Flask'],
      ['Customer Support Chatbot with Intent Detection', 'Python, Rasa, Flask, React'],
    ],
  },
  'CSE / IT|Computer Vision': {
    context: 'attendance, waste segregation, vehicle plates and retail shelves',
    approach: 'image recognition with convolutional neural networks',
    projects: [
      ['Smart Attendance using Face Recognition', 'OpenCV, Python, MySQL'],
      ['Waste Segregation using Image Recognition', 'Python, TensorFlow, OpenCV'],
      ['Vehicle Number Plate Recognition System', 'OpenCV, Python, MySQL'],
      ['Retail Shelf Empty-Detection System', 'OpenCV, Python, Flask'],
    ],
  },
  'CSE / IT|Mobile App Development': {
    context: 'campus navigation, events, health appointments and transport ticketing',
    approach: 'cross-platform mobile application development with cloud APIs',
    projects: [
      ['Smart Campus Navigation Mobile App', 'Flutter, Firebase, Google Maps'],
      ['Campus Event Management Mobile App', 'Flutter, Node.js, Firebase'],
      ['Rural Health Appointment Mobile App', 'Flutter, Node.js, MySQL'],
      ['Public Transport Ticket Booking App', 'Flutter, Node.js, Razorpay'],
    ],
  },
  'ECE|IoT': {
    context: 'home automation, industry, greenhouses and smart buildings',
    approach: 'embedded sensor nodes with wireless telemetry',
    projects: [
      ['Smart Home Automation using IoT', 'ESP32, MQTT, React'],
      ['Industrial Sensor Node with LoRa Telemetry', 'ESP32, LoRa, MQTT, Thingspeak'],
      ['Agricultural Greenhouse Monitoring System', 'ESP32, DHT22, Soil Moisture Sensor, Thingspeak'],
      ['Smart Building Occupancy and Air Quality Monitor', 'Arduino, ESP8266, MQTT, React'],
    ],
  },
  'ECE|Embedded Systems': {
    context: 'data acquisition, patient vitals, irrigation and door access',
    approach: 'microcontroller programming with real-time sensor interfacing',
    projects: [
      ['ARM-Based Data Acquisition System', 'STM32, ADC, SPI, Python'],
      ['Embedded Patient Vital Sign Monitor', 'Arduino, MAX30100, DS18B20, OLED'],
      ['Automatic Irrigation Controller using Microcontroller', 'Arduino, Relay, Soil Sensor, Node-RED'],
      ['Embedded Smart Door Access with RFID', 'Arduino, RFID, Servo, EEPROM'],
    ],
  },
  'ECE|Signal Processing': {
    context: 'FIR filtering, speech, ECG and audio spectrum analysis',
    approach: 'digital signal processing with FFT and filtering algorithms',
    projects: [
      ['FPGA-Based FIR Filter Design and Implementation', 'Verilog, Xilinx Vivado, MATLAB'],
      ['Speech Signal Noise Reduction using DSP', 'MATLAB, STM32, I2S Microphone'],
      ['ECG Signal Denoising and Feature Extraction', 'Python, SciPy, NumPy'],
      ['Audio Spectrum Analyzer with Real-Time Display', 'Arduino, FFT, TFT Display'],
    ],
  },
  'ECE|Computer Vision': {
    context: 'license plates, image links, edge detection and surveillance',
    approach: 'embedded computer vision on low-power hardware',
    projects: [
      ['Embedded License Plate Recognition Camera', 'Raspberry Pi, OpenCV, Python'],
      ['Digital Image Transmission over Embedded Link', 'ESP32-CAM, Wi-Fi, Python'],
      ['Real-Time Object Detection on Edge Device', 'Raspberry Pi, TensorFlow Lite, OpenCV'],
      ['Embedded Smart Surveillance Camera with Motion Detection', 'ESP32-CAM, MQTT, React'],
    ],
  },
  'ECE|VLSI': {
    context: 'CMOS circuits, ALU design, encryption cores and comparators',
    approach: 'digital and analog VLSI design with HDL simulation',
    projects: [
      ['Low-Power CMOS Inverter Design and Simulation', 'Cadence Virtuoso, Verilog, MATLAB'],
      ['4-Bit ALU Design using Verilog HDL', 'Verilog, Xilinx Vivado, ModelSim'],
      ['FPGA Implementation of AES Encryption Core', 'Verilog, Xilinx Vivado, Python'],
      ['VLSI Design of 8-Bit Comparator with Power Analysis', 'Cadence, Verilog, LTspice'],
    ],
  },
  'ECE|Wireless Networks': {
    context: 'Zigbee, GPS tracking, Wi-Fi positioning and forest fire alerts',
    approach: 'wireless sensor networking with RF modules and geolocation',
    projects: [
      ['Zigbee-Based Indoor Environmental Monitoring Network', 'Zigbee, Arduino, Thingspeak'],
      ['GPS-Based Vehicle Tracking and Geofencing System', 'ESP32, GPS, GSM, React'],
      ['Wi-Fi Signal Strength Mapping and Indoor Positioning', 'ESP32, MQTT, Python'],
      ['Wireless Sensor Network for Forest Fire Detection', 'LoRa, ESP32, DHT22, React'],
    ],
  },

  'EEE|IoT': {
    context: 'solar plants, energy meters, motors and electrical panels',
    approach: 'electrical parameter sensing with IoT telemetry',
    projects: [
      ['Solar Power Monitoring System', 'Arduino, IoT, Python'],
      ['Smart Energy Meter with Power Monitoring', 'ESP32, PZEM-004T, MQTT, React'],
      ['Industrial Motor Temperature and Vibration Monitor', 'ESP32, DS18B20, Accelerometer, Node-RED'],
      ['Electrical Panel Safety Monitoring System', 'Arduino, Current Sensor, GSM, React'],
    ],
  },
  'EEE|Power Systems': {
    context: 'fault detection, power factor, transformers and smart grids',
    approach: 'power system measurement, protection and demand analysis',
    projects: [
      ['Intelligent Electrical Fault Detection System', 'ESP32, CT Sensor, MQTT, React'],
      ['Automatic Power Factor Correction System', 'Arduino, CT Sensor, Relay, MATLAB'],
      ['Distribution Transformer Load Monitoring', 'ESP32, IoT, InfluxDB, React'],
      ['Smart Grid Demand Response Dashboard', 'Python, Pandas, React, MySQL'],
    ],
  },
  'EEE|Renewable Energy': {
    context: 'solar tracking, wind monitoring, hybrid systems and rooftop generation',
    approach: 'renewable energy conversion with monitoring and forecasting',
    projects: [
      ['Solar Power Tracking System with MPPT', 'Arduino, MPPT Controller, Solar Panel, React'],
      ['Wind Energy Monitoring and Forecasting Dashboard', 'ESP32, Anemometer, Python, React'],
      ['Hybrid Solar-Wind Energy Management System', 'Arduino, MQTT, Python, React'],
      ['Rooftop Solar Generation Estimator', 'Python, Pandas, Streamlit, MySQL'],
    ],
  },
  'EEE|Battery Management': {
    context: 'EV packs, lithium-ion cells, charge controllers and thermal safety',
    approach: 'battery state estimation with thermal and charge protection',
    projects: [
      ['EV Battery Monitoring System', 'ESP32, BMS, CAN Bus, React'],
      ['Lithium-Ion Battery State-of-Charge Estimation', 'Python, Kalman Filter, Arduino'],
      ['Solar Battery Charge Controller with Protection', 'Arduino, MOSFET, BMS, React'],
      ['Battery Thermal Runaway Early Warning System', 'ESP32, Temperature Sensors, MQTT'],
    ],
  },
  'EEE|Automation': {
    context: 'motor drives, street lighting, irrigation pumps and substations',
    approach: 'electrical automation with PLC, VFD and SCADA monitoring',
    projects: [
      ['Industrial Motor Speed Control using VFD', 'Arduino, VFD, MQTT, React'],
      ['Automatic Street Lighting with Energy Optimization', 'ESP32, LDR, Relay, MQTT'],
      ['Smart Irrigation Pump Control with Power Monitoring', 'ESP32, Relay, Flow Sensor, MQTT'],
      ['Electrical Substation Automation Monitoring', 'PLC, SCADA, MQTT, React'],
    ],
  },

  'Mechanical|Machine Learning': {
    context: 'CNC machines, predictive maintenance, bearings and milling',
    approach: 'mechanical fault diagnosis using vibration and sensor data',
    projects: [
      ['CNC Tool Condition Monitoring', 'Python, Sensors, ML'],
      ['IoT-Based Machine Predictive Maintenance', 'ESP32, Vibration Sensor, Python, Grafana'],
      ['Bearing Fault Diagnosis using Vibration Analysis', 'Python, SciPy, Scikit-learn, Arduino'],
      ['Surface Roughness Prediction in Milling Operations', 'Python, Scikit-learn, Pandas'],
    ],
  },
  'Mechanical|Automation': {
    context: 'conveyors, hydraulic presses and industrial assembly lines',
    approach: 'industrial automation with PLC, actuators and safety interlocks',
    projects: [
      ['Automated Material Handling Conveyor System', 'Arduino, Servo, IR Sensors, Node-RED'],
      ['Automatic Conveyor Sorting System', 'ESP32, Color Sensor, Servo, React'],
      ['Automatic Hydraulic Press Control System', 'PLC, Hydraulic Pump, Pressure Sensor, HMI'],
      ['Industrial Assembly Line Monitoring and Control', 'PLC, SCADA, MQTT, React'],
    ],
  },
  'Mechanical|Robotics': {
    context: 'industrial arms, pick-and-place tasks, warehouses and collaboration',
    approach: 'robot kinematics with actuator control and vision guidance',
    projects: [
      ['Robotic Arm for Industrial Automation', 'Arduino, Servo, Gripper, Python'],
      ['Pick-and-Place Robot with Vision Guidance', 'Raspberry Pi, OpenCV, Robotic Arm'],
      ['Mobile Robot for Warehouse Material Transport', 'ESP32, Motor Driver, Ultrasonic Sensor'],
      ['Collaborative Robot Safety Monitoring System', 'Python, LiDAR, MQTT, React'],
    ],
  },
  'Mechanical|Thermal Analysis': {
    context: 'boilers, machine cooling, refrigeration and heat exchangers',
    approach: 'thermal measurement, heat transfer analysis and simulation',
    projects: [
      ['Waste Heat Recovery System for Industrial Boiler', 'Arduino, Temperature Sensors, Heat Exchanger'],
      ['Smart Cooling System for Industrial Machines', 'ESP32, Temperature Sensor, Fan Controller'],
      ['Solar-Powered Refrigeration System', 'Solar Panel, Peltier Module, ESP32, MQTT'],
      ['Thermal Performance Analysis of Heat Exchanger', 'MATLAB, ANSYS Fluent, Python'],
    ],
  },
  'Mechanical|Design & Simulation': {
    context: 'gear inspection, CNC design, structural brackets and stirrers',
    approach: 'CAD/CAM modelling with finite element simulation',
    projects: [
      ['Design of an Automated Gear Inspection System', 'Python, OpenCV, Servo, CAD'],
      ['CAD/CAM Design of a Portable CNC Mini Mill', 'Fusion 360, Arduino, GRBL'],
      ['Finite Element Analysis of a Mechanical Bracket', 'ANSYS, SolidWorks, Python'],
      ['Design and Simulation of a Mechanical Stirrer', 'SolidWorks, ANSYS, MATLAB'],
    ],
  },

  'Civil|Computer Vision': {
    context: 'concrete cracks, construction safety, pavements and facades',
    approach: 'image-based civil infrastructure inspection with deep learning',
    projects: [
      ['Structural Crack Detection using Computer Vision', 'OpenCV, Python, CNN'],
      ['Construction Site Safety Helmet Detection', 'YOLOv8, OpenCV, Python'],
      ['Pavement Pothole Detection from Road Images', 'OpenCV, Python, TensorFlow'],
      ['Building Facade Damage Assessment using Image Segmentation', 'Python, U-Net, OpenCV'],
    ],
  },
  'Civil|Structural Analysis': {
    context: 'buildings, bridges, beams and earthquake-resistant design',
    approach: 'structural health monitoring with sensors and FEM analysis',
    projects: [
      ['Smart Structural Health Monitoring System', 'ESP32, Accelerometer, Strain Gauge, React'],
      ['Earthquake-Resistant Building Analysis using ETABS', 'ETABS, MATLAB, Python'],
      ['Bridge Load Monitoring and Safety Assessment', 'Load Cell, ESP32, MQTT, React'],
      ['Reinforced Concrete Beam Failure Prediction', 'Python, Scikit-learn, MATLAB'],
    ],
  },
  'Civil|Smart Cities': {
    context: 'traffic, lighting, transport information and municipal waste',
    approach: 'urban infrastructure monitoring with sensors and dashboards',
    projects: [
      ['Smart Traffic Infrastructure Management System', 'ESP32, IR Sensors, React, MQTT'],
      ['Smart Street Lighting and Pollution Monitoring', 'ESP32, Air Quality Sensor, MQTT'],
      ['Integrated Public Transport Information System', 'React, Node.js, GPS, MySQL'],
      ['Smart Waste Bin Monitoring for Municipal Areas', 'ESP32, Ultrasonic Sensor, MQTT'],
    ],
  },
  'Civil|Environmental Monitoring': {
    context: 'rainwater, dust, lakes and groundwater resources',
    approach: 'environmental sensing with water and air quality telemetry',
    projects: [
      ['Rainwater Harvesting Optimization System', 'ESP32, Rain Sensor, Tank Level Sensor, React'],
      ['Construction Site Dust and Noise Monitoring', 'ESP32, PM2.5 Sensor, Sound Sensor'],
      ['Water Quality Monitoring for Local Lakes', 'ESP32, pH Sensor, Turbidity Sensor, React'],
      ['Groundwater Level and Soil Moisture Monitoring', 'ESP32, Soil Sensor, MQTT'],
    ],
  },

  'Cyber Security|Cyber Security': {
    context: 'phishing, intrusions, malware behaviour and security operations',
    approach: 'threat detection with machine learning and security analytics',
    projects: [
      ['Phishing URL Detection using Machine Learning', 'Python, Scikit-learn, Flask'],
      ['Network Intrusion Detection System', 'Python, Scikit-learn, Flask'],
      ['Malware Behavior Analysis using Sandboxing', 'Python, Cuckoo Sandbox, Flask'],
      ['SIEM Dashboard for Real-Time Security Alerts', 'Elasticsearch, Logstash, Kibana, Python'],
    ],
  },
  'Cyber Security|Network Security': {
    context: 'firewalls, encryption verification, Wi-Fi attacks and VPNs',
    approach: 'network traffic analysis with hardening and anomaly detection',
    projects: [
      ['Firewall Rule Optimization and Anomaly Detection', 'Python, Scikit-learn, pfSense'],
      ['Network Traffic Encryption Verification Tool', 'Python, Wireshark, OpenSSL'],
      ['Wi-Fi Deauthentication Attack Detection', 'Python, Scapy, Raspberry Pi'],
      ['Secure VPN Configuration Monitoring Dashboard', 'OpenVPN, Python, React'],
    ],
  },
  'Cyber Security|Ethical Hacking': {
    context: 'vulnerability scanning, web testing, passwords and awareness',
    approach: 'authorized penetration testing with documented remediation',
    projects: [
      ['Vulnerability Scanning and Reporting Tool', 'Python, Nmap, Flask'],
      ['Web Application Security Testing Framework', 'OWASP ZAP, Python, React'],
      ['Password Strength and Breach Detection Tool', 'Python, Have I Been Pwned API, Flask'],
      ['Social Engineering Awareness Simulator', 'React, Node.js, MySQL'],
    ],
  },
  'Cyber Security|Cryptography': {
    context: 'file encryption, signatures, homomorphic computation and key management',
    approach: 'modern cryptographic primitives with secure key handling',
    projects: [
      ['AES-Based Secure File Encryption Tool', 'Python, cryptography, Flask'],
      ['Digital Signature Verification System', 'Python, RSA, SHA-256, Flask'],
      ['Homomorphic Encryption for Secure Computation', 'Python, Pyfhel, Flask'],
      ['Key Management and Certificate Validation System', 'Python, OpenSSL, React'],
    ],
  },
  'Cyber Security|Digital Forensics': {
    context: 'disk images, network logs, mobile devices and memory artifacts',
    approach: 'digital evidence acquisition with hashing and timeline analysis',
    projects: [
      ['Disk Image Acquisition and Hash Verification Tool', 'Python, SHA-256, Flask'],
      ['Network Log Timeline Reconstruction Tool', 'Python, Elasticsearch, React'],
      ['Mobile Device Forensics Evidence Extractor', 'Python, ADB, SQLite'],
      ['Memory Forensics Artifact Analyzer', 'Volatility, Python, React'],
    ],
  },

  'B.Sc Computer Science / IT|Data Science': {
    context: 'student performance, placements, library use and weather records',
    approach: 'exploratory data analysis with predictive dashboards',
    projects: [
      ['Student Performance Predictor', 'Python, Pandas, Scikit-learn'],
      ['Campus Placement Trend Analysis Dashboard', 'Python, Pandas, Power BI'],
      ['Library Circulation Pattern Analysis', 'Python, Pandas, Plotly'],
      ['Local Weather Data Analysis Dashboard', 'Python, Pandas, Flask'],
    ],
  },
  'B.Sc Computer Science / IT|Web Development': {
    context: 'campus notices, quizzes, events, departmental sites, helpdesks, hostel services and IT service portals',
    approach: 'responsive full-stack web applications with secure role-based workflows',
    projects: [
      ['Digital Notice Board for College Campuses', 'React, Node.js, MySQL'],
      ['Online Quiz and Assessment Portal', 'React, Node.js, MySQL'],
      ['College Event Registration Portal', 'React, Node.js, MySQL'],
      ['Student Attendance Analytics Portal', 'React, Node.js, MySQL'],
      ['Departmental Website with CMS', 'React, Node.js, MySQL'],
      ['Online Examination Result Portal', 'React, Node.js, MySQL'],
      ['Blog and Article Publishing Platform', 'React, Node.js, Markdown'],
      ['College Club Activity Portal', 'React, Node.js, MySQL'],
      ['Smart Campus Helpdesk Portal', 'React, Node.js, MySQL'],
      ['College Transport Bus Tracking Portal', 'React, Node.js, GPS'],
      ['Food Court Order and Billing Portal', 'React, Node.js, MySQL'],
      ['Hostel Room Complaint Management System', 'React, Node.js, MySQL'],
      ['IT Helpdesk Ticketing Portal', 'React, Node.js, MySQL'],
      ['Software Asset Inventory Portal', 'React, Node.js, MySQL'],
      ['College Lab Booking Portal', 'React, Node.js, MySQL'],
      ['Network Device Inventory Portal', 'React, Node.js, MySQL'],
    ],
  },
  'B.Sc Computer Science / IT|Machine Learning': {
    context: 'dropout risk, courses, grades and placement shortlisting',
    approach: 'classical machine learning on academic datasets',
    projects: [
      ['Student Dropout Prediction using ML', 'Python, Scikit-learn, Flask'],
      ['Course Recommendation Engine', 'Python, Scikit-learn, Flask'],
      ['Exam Result Grade Prediction', 'Python, Pandas, Scikit-learn'],
      ['Placements Shortlisting Classifier', 'Python, Scikit-learn, Flask'],
    ],
  },
  'B.Sc Computer Science / IT|Database Systems': {
    context: 'student records, faculty workload, libraries, scholarships, courses, attendance and marksheets',
    approach: 'normalized relational schema design with role-based portals and SQL reporting',
    projects: [
      ['Student Record Management System', 'React, Node.js, MySQL'],
      ['Faculty Workload Management System', 'React, Node.js, MySQL'],
      ['Library Book Issue-Return Portal', 'React, Node.js, MySQL'],
      ['Scholarship Application Management Portal', 'React, Node.js, MySQL'],
      ['College Course Catalog Database', 'MySQL, Node.js, React'],
      ['Student Attendance Database with Normalization', 'MySQL, Node.js, React'],
      ['Library Inventory Database System', 'MySQL, Node.js, React'],
      ['Examination Marksheet Database Portal', 'MySQL, Node.js, React'],
    ],
  },
  'B.Sc Computer Science / IT|Networking': {
    context: 'campus LANs, cable faults, router backups and bandwidth',
    approach: 'network administration with configuration and monitoring tools',
    projects: [
      ['Campus LAN Inventory and Monitoring Tool', 'Python, SNMP, MySQL'],
      ['Network Cable Fault Reporting Portal', 'React, Node.js, MySQL'],
      ['Router Configuration Backup System', 'Python, SSH, MySQL'],
      ['Bandwidth Usage Monitoring Dashboard', 'Python, SNMP, Grafana'],
    ],
  },
  'B.Sc Computer Science / IT|Cyber Security': {
    context: 'phishing emails, passwords, file sharing and network scans',
    approach: 'security awareness with practical scanning and reporting',
    projects: [
      ['Phishing Email Awareness Tool', 'Python, Flask, MySQL'],
      ['Password Policy Compliance Checker', 'Python, Flask, MySQL'],
      ['Secure File Sharing Portal', 'React, Node.js, AES-256'],
      ['Network Scan Reporting Dashboard', 'Python, Nmap, React'],
    ],
  },
  'B.Sc Computer Science / IT|Cloud Computing': {
    context: 'cloud storage, cost tracking, virtual labs and backup jobs',
    approach: 'cloud service configuration and automation',
    projects: [
      ['Cloud File Storage and Sharing Platform', 'AWS S3, Node.js, React'],
      ['Cloud Cost Usage Dashboard', 'AWS Cost Explorer, Python, React'],
      ['Virtual Lab Deployment Portal', 'Docker, Node.js, React'],
      ['Cloud Backup Scheduler', 'AWS S3, Node.js, Cron'],
    ],
  },

  'BCA|Web Development': {
    context: 'rural libraries, assignments, local businesses and college notices',
    approach: 'responsive full-stack web development',
    projects: [
      ['Digital Library for Rural Schools', 'React, Node.js, MySQL'],
      ['College Assignment Submission Portal', 'React, Node.js, MySQL'],
      ['Local Business Directory Website', 'React, Node.js, MySQL'],
      ['Online Notice and Event Portal', 'React, Node.js, MySQL'],
    ],
  },
  'BCA|Mobile App Development': {
    context: 'timetables, campus tours, language learning and shop billing',
    approach: 'cross-platform mobile apps with local and cloud storage',
    projects: [
      ['College Timetable Mobile App', 'Flutter, Firebase'],
      ['Campus Tour Guide Mobile App', 'Flutter, Google Maps'],
      ['Local Language Learning App', 'Flutter, SQLite'],
      ['Small Shop Billing Mobile App', 'Flutter, SQLite'],
    ],
  },
  'BCA|Database Systems': {
    context: 'hostels, memberships, groceries and vehicle service records',
    approach: 'database modeling with normalized tables and reports',
    projects: [
      ['Hostel Room Allocation Database', 'MySQL, Node.js, React'],
      ['Customer Membership Database', 'MySQL, Node.js, React'],
      ['Grocery Store Inventory Database', 'MySQL, Node.js, React'],
      ['Vehicle Service Record Database', 'MySQL, Node.js, React'],
    ],
  },
  'BCA|Software Engineering': {
    context: 'agile planning, bug tracking, requirements and testing',
    approach: 'software engineering lifecycle with structured documentation',
    projects: [
      ['Agile Project Tracking Tool', 'React, Node.js, MySQL'],
      ['Bug Reporting and Issue Tracker', 'React, Node.js, MySQL'],
      ['Requirement Traceability Matrix Tool', 'React, Node.js, MySQL'],
      ['Software Test Case Management System', 'React, Node.js, MySQL'],
    ],
  },

  'Data Science|Data Analytics': {
    context: 'retail, transport, libraries and customer reviews',
    approach: 'data cleaning, visualization and actionable dashboards',
    projects: [
      ['Retail Sales Analytics Dashboard', 'Python, Pandas, Power BI'],
      ['Public Transport Passenger Analytics', 'Python, Pandas, Plotly'],
      ['Campus Library Usage Analytics', 'Python, Pandas, Plotly'],
      ['Local Business Review Analytics', 'Python, NLTK, Power BI'],
    ],
  },
  'Data Science|Machine Learning': {
    context: 'customers, housing, loans, movies, spam, credit, equipment health and student engagement',
    approach: 'predictive modelling with model comparison, evaluation and tabular datasets',
    projects: [
      ['Customer Churn Prediction Model', 'Python, Scikit-learn, Flask'],
      ['House Price Prediction Model', 'Python, Scikit-learn, Pandas'],
      ['Loan Default Risk Classifier', 'Python, Scikit-learn, Flask'],
      ['Movie Recommendation Engine', 'Python, Scikit-learn, Flask'],
      ['Spam Email Classifier', 'Python, Scikit-learn, Flask'],
      ['Credit Scoring Model', 'Python, Scikit-learn, Pandas'],
      ['Predictive Maintenance for Office Equipment', 'Python, Scikit-learn, Flask'],
      ['Student Engagement Prediction', 'Python, Pandas, Scikit-learn'],
    ],
  },
  'Data Science|Artificial Intelligence': {
    context: 'tutoring, recruitment, inventory and traffic advice',
    approach: 'applied AI agents with reasoning and recommendation',
    projects: [
      ['AI-Based Intelligent Tutoring System', 'Python, TensorFlow, Flask'],
      ['AI-Powered Resume Screening Assistant', 'Python, spaCy, Flask'],
      ['AI-Driven Inventory Planner', 'Python, Scikit-learn, Flask'],
      ['AI-Based Smart Traffic Advisor', 'Python, OpenCV, Flask'],
    ],
  },
  'Data Science|NLP': {
    context: 'essays, documents, reviews and grammar assistance',
    approach: 'text preprocessing with language models and transformers',
    projects: [
      ['Automatic Essay Scoring System', 'Python, Transformers, Flask'],
      ['Multilingual Document Summarizer', 'Python, Hugging Face, Flask'],
      ['Sentiment Analysis for Product Reviews', 'Python, NLTK, Flask'],
      ['Grammar Correction Assistant', 'Python, Transformers, React'],
    ],
  },
  'Data Science|Computer Vision': {
    context: 'digits, attendance, surveillance frames and document scans',
    approach: 'image classification and vision preprocessing',
    projects: [
      ['Handwritten Digit Recognition System', 'Python, TensorFlow, OpenCV'],
      ['Face Attendance System for Small Classes', 'OpenCV, Python, MySQL'],
      ['Object Counting from CCTV Frames', 'OpenCV, Python, Flask'],
      ['Document Scanner with Perspective Correction', 'OpenCV, Python, Flask'],
    ],
  },
  'Data Science|Visualization': {
    context: 'census, public health, sports and election data',
    approach: 'interactive visualization with charts and filters',
    projects: [
      ['Interactive Census Data Dashboard', 'Python, Plotly, Dash'],
      ['Public Health Data Visualization Dashboard', 'Python, Plotly, Dash'],
      ['Sports Performance Visualization Dashboard', 'Python, Plotly, Pandas'],
      ['Election Result Visualization Dashboard', 'Python, Plotly, Dash'],
    ],
  },
  'Data Science|Big Data': {
    context: 'social trends, clickstreams, sensors and health records',
    approach: 'large-scale data pipelines with distributed processing',
    projects: [
      ['Social Media Trend Aggregation Dashboard', 'PySpark, Python, Plotly'],
      ['E-Commerce Clickstream Analytics', 'PySpark, Hadoop, React'],
      ['Smart City Sensor Data Pipeline', 'Kafka, PySpark, InfluxDB'],
      ['Public Health Record Analytics Pipeline', 'Hadoop, PySpark, Python'],
    ],
  },

  'Commerce|Accounting Systems': {
    context: 'retail billing, ledgers, GST invoices and payroll',
    approach: 'double-entry accounting workflows with automated reports',
    projects: [
      ['Retail Billing and Accounting Software', 'React, Node.js, MySQL'],
      ['Small Business Ledger Management System', 'React, Node.js, MySQL'],
      ['GST Invoice Management Portal', 'React, Node.js, MySQL'],
      ['Payroll Accounting Dashboard', 'React, Node.js, MySQL'],
    ],
  },
  'Commerce|Sales Forecasting': {
    context: 'retail revenue, seasonal demand, replenishment and multi-store sales',
    approach: 'time-series forecasting with business dashboards',
    projects: [
      ['Retail Sales Forecasting Dashboard', 'Python, Excel, Power BI'],
      ['Monthly Revenue Prediction using Time Series', 'Python, Statsmodels, Power BI'],
      ['Inventory Replenishment Forecast Tool', 'Python, Pandas, Flask'],
      ['Seasonal Demand Forecasting Dashboard', 'Python, Statsmodels, Plotly'],
      ['Multi-Store Sales Comparison Dashboard', 'Python, Pandas, Power BI'],
    ],
  },
  'Commerce|E-Commerce': {
    context: 'marketplaces, coupons, deliveries and customer reviews',
    approach: 'commerce platform development with order workflows',
    projects: [
      ['Multi-Vendor Online Marketplace', 'React, Node.js, MySQL'],
      ['Discount Coupon Management Portal', 'React, Node.js, MySQL'],
      ['Order Tracking and Delivery Dashboard', 'React, Node.js, MySQL'],
      ['Customer Review and Rating System', 'React, Node.js, MySQL'],
    ],
  },
  'Commerce|Finance Analytics': {
    context: 'expenses, mutual funds, cash flow and card spending',
    approach: 'financial data analysis with visual reporting',
    projects: [
      ['Personal Expense Analytics Dashboard', 'Python, Pandas, Power BI'],
      ['Mutual Fund Performance Dashboard', 'Python, Pandas, Plotly'],
      ['Business Cash Flow Analyzer', 'Python, Pandas, Flask'],
      ['Credit Card Spending Analyzer', 'Python, Pandas, Power BI'],
    ],
  },

  'Mathematics|Statistical Analysis': {
    context: 'academic scores, cricket, weather and survey data',
    approach: 'statistical testing, distributions and report generation',
    projects: [
      ['Academic Score Statistical Analysis Tool', 'Python, SciPy, Pandas'],
      ['Cricket Performance Statistical Dashboard', 'Python, Pandas, Plotly'],
      ['Weather Data Distribution Analyzer', 'Python, SciPy, Matplotlib'],
      ['Survey Data Statistical Report Generator', 'Python, Pandas, Seaborn'],
    ],
  },
  'Mathematics|Optimization': {
    context: 'bus routes, storage space, seating plans and deliveries',
    approach: 'operations research models with optimization algorithms',
    projects: [
      ['College Bus Route Optimization', 'Python, OR-Tools, Flask'],
      ['Warehouse Storage Space Optimization', 'Python, OR-Tools, Pandas'],
      ['Examination Seating Arrangement Optimizer', 'Python, OR-Tools, Flask'],
      ['Delivery Route Optimization Tool', 'Python, OR-Tools, React'],
    ],
  },
  'Mathematics|Numerical Methods': {
    context: 'root finding, linear systems, integration and heat equations',
    approach: 'numerical algorithms with visual convergence analysis',
    projects: [
      ['Root Finding Calculator with Newton-Raphson', 'Python, Flask, Matplotlib'],
      ['Linear System Solver using Gaussian Elimination', 'Python, NumPy, Flask'],
      ['Numerical Integration Visualizer', 'Python, Matplotlib, Flask'],
      ['Heat Equation Simulation using Finite Differences', 'Python, NumPy, Matplotlib'],
    ],
  },

  'Physics|Data Analysis': {
    context: 'weather, pendulum motion, solar radiation and sound intensity',
    approach: 'experimental data analysis with curve fitting and plots',
    projects: [
      ['Weather Data Analytics Dashboard', 'Python, Flask, Charts.js'],
      ['Pendulum Motion Data Analysis Tool', 'Python, SciPy, Matplotlib'],
      ['Solar Radiation Data Analyzer', 'Python, Pandas, Plotly'],
      ['Sound Intensity Measurement Dashboard', 'Python, NumPy, Flask'],
      ['Projectile Motion Data Visualization', 'Python, Matplotlib, Flask'],
    ],
  },
  'Physics|Instrumentation': {
    context: 'oscilloscopes, photodiodes, environmental logging and distance',
    approach: 'instrument design with sensor calibration and data logging',
    projects: [
      ['Digital Oscilloscope Using Arduino', 'Arduino, ADC, Processing'],
      ['Photodiode Light Intensity Meter', 'Arduino, Photodiode, OLED'],
      ['Temperature and Humidity Data Logger', 'ESP32, DHT22, SD Card'],
      ['Ultrasonic Distance Measurement System', 'Arduino, HC-SR04, LCD'],
    ],
  },
  'Physics|Simulation': {
    context: 'projectiles, oscillations, circuits and wave behaviour',
    approach: 'physics simulation with numerical integration and visuals',
    projects: [
      ['Projectile Motion Simulator', 'Python, Pygame, NumPy'],
      ['Simple Harmonic Motion Simulator', 'Python, Matplotlib, NumPy'],
      ['DC Circuit Transient Simulator', 'Python, SciPy, Matplotlib'],
      ['Wave Interference Simulation Tool', 'Python, NumPy, Pygame'],
    ],
  },

  'Chemistry|Lab Automation': {
    context: 'titration, pH logging, solution preparation and reagents',
    approach: 'laboratory process automation with data recording',
    projects: [
      ['Automated Titration Data Recorder', 'Arduino, Load Cell, Python'],
      ['pH Monitoring and Logging System', 'Arduino, pH Sensor, SD Card'],
      ['Chemical Solution Preparation Calculator', 'React, Node.js, MySQL'],
      ['Lab Inventory and Reagent Tracker', 'React, Node.js, MySQL'],
    ],
  },
  'Chemistry|Data Analysis': {
    context: 'titration curves, reaction rates, spectroscopy and concentration',
    approach: 'chemical data processing with calibration and visualization',
    projects: [
      ['Titration Curve Analysis Tool', 'Python, SciPy, Matplotlib'],
      ['Reaction Rate Data Analyzer', 'Python, Pandas, Matplotlib'],
      ['Spectroscopy Data Visualization Tool', 'Python, Pandas, Plotly'],
      ['Chemical Concentration Calculator', 'Python, Flask, NumPy'],
    ],
  },
  'Chemistry|Molecular Simulation': {
    context: 'docking, protein structures, bond geometry and orbitals',
    approach: 'molecular visualization with computational chemistry tools',
    projects: [
      ['Molecular Docking Visualization Tool', 'Python, PyMOL, RDKit'],
      ['Protein Structure Viewer', 'Python, Biopython, React'],
      ['Chemical Bond Geometry Simulator', 'Python, RDKit, Plotly'],
      ['Molecular Orbital Visualization Dashboard', 'Python, NumPy, Plotly'],
    ],
  },

  'Biotechnology|Bioinformatics': {
    context: 'DNA sequences, proteins, primers and phylogenetic trees',
    approach: 'biological sequence analysis with visualization tools',
    projects: [
      ['DNA Sequence Alignment Viewer', 'Python, Biopython, React'],
      ['Protein Sequence Feature Analyzer', 'Python, Biopython, Flask'],
      ['Primer Design Calculator', 'Python, Biopython, Flask'],
      ['Phylogenetic Tree Visualization Tool', 'Python, Biopython, Plotly'],
    ],
  },
  'Biotechnology|Data Analysis': {
    context: 'enzyme activity, microbial growth, trials and gene expression',
    approach: 'biological experimental data analysis with dashboards',
    projects: [
      ['Enzyme Activity Data Analyzer', 'Python, Pandas, SciPy'],
      ['Microbial Growth Curve Dashboard', 'Python, Pandas, Plotly'],
      ['Clinical Trial Data Summary Tool', 'Python, Pandas, Flask'],
      ['Gene Expression Data Visualization', 'Python, Pandas, Seaborn'],
    ],
  },
  'Biotechnology|Lab Automation': {
    context: 'microplates, incubators, sterilizers and sample tracking',
    approach: 'biotech lab workflow automation with monitoring and barcodes',
    projects: [
      ['Automated Microplate Reader Data Logger', 'Arduino, Python, MySQL'],
      ['Incubator Temperature Monitoring System', 'ESP32, DS18B20, MQTT'],
      ['Sterilization Cycle Monitor', 'Arduino, Temperature Sensor, React'],
      ['Lab Sample Barcode Tracking System', 'React, Node.js, MySQL'],
    ],
  },

  'Biomedical|Medical Sensors': {
    context: 'pulse oximetry, temperature, blood pressure and glucose data',
    approach: 'biomedical sensor interfacing with calibrated measurements',
    projects: [
      ['Wearable Pulse Oximeter with ESP32', 'ESP32, MAX30100, React'],
      ['Body Temperature Monitoring Sensor', 'Arduino, DS18B20, OLED'],
      ['Non-Invasive Blood Pressure Monitor', 'Arduino, Pressure Sensor, Python'],
      ['Glucose Sensor Data Logger', 'ESP32, GLUCOSE Sensor, Thingspeak'],
    ],
  },
  'Biomedical|Signal Processing': {
    context: 'EEG, EMG, heart-rate variability and photoplethysmography',
    approach: 'biomedical signal filtering with feature extraction',
    projects: [
      ['EEG Signal Feature Extraction', 'Python, SciPy, MNE'],
      ['EMG Signal Noise Removal', 'Python, SciPy, NumPy'],
      ['Heart Rate Variability Analyzer', 'Python, SciPy, Pandas'],
      ['Photoplethysmography Signal Analysis', 'Python, SciPy, Matplotlib'],
    ],
  },
  'Biomedical|Machine Learning': {
    context: 'ECG, gene expression, sepsis risk and readmission records',
    approach: 'clinical machine learning with validated evaluation metrics',
    projects: [
      ['ECG Signal Classification', 'Python, SciPy, ML'],
      ['Cancer Gene Expression Classifier', 'Python, Scikit-learn, Pandas'],
      ['Sepsis Early Warning Model', 'Python, Scikit-learn, Flask'],
      ['Medical Record Readmission Predictor', 'Python, Scikit-learn, MySQL'],
    ],
  },
  'Biomedical|Medical Devices': {
    context: 'ECG acquisition, stethoscopes, infusion pumps and mobility aids',
    approach: 'assistive medical device prototyping with safety checks',
    projects: [
      ['Portable ECG Acquisition Device', 'Arduino, AD8232, OLED'],
      ['Digital Stethoscope with Recording', 'ESP32, Microphone, SD Card'],
      ['Smart Infusion Pump Monitor', 'ESP32, Flow Sensor, MQTT'],
      ['Wheelchair Fall Detection Device', 'ESP32, Accelerometer, GSM'],
    ],
  },

  'Healthcare|AI in Healthcare': {
    context: 'symptom checking, radiology priority, triage and medication safety',
    approach: 'clinical AI assistance with explainable recommendations',
    projects: [
      ['AI-Based Disease Symptom Checker', 'Python, Flask, MySQL'],
      ['AI-Assisted Radiology Report Prioritization', 'Python, NLP, Flask'],
      ['AI-Driven Patient Triage Assistant', 'Python, Scikit-learn, Flask'],
      ['AI-Based Medication Interaction Checker', 'Python, RDKit, Flask'],
    ],
  },
  'Healthcare|Patient Management': {
    context: 'OPD queues, beds, insurance and follow-up care',
    approach: 'patient workflow management with secure records',
    projects: [
      ['OPD Patient Queue Management System', 'React, Node.js, MySQL'],
      ['Patient Bed Allocation Portal', 'React, Node.js, MySQL'],
      ['Insurance Claim Status Portal', 'React, Node.js, MySQL'],
      ['Patient Feedback and Follow-up System', 'React, Node.js, MySQL'],
    ],
  },
  'Healthcare|Telemedicine': {
    context: 'video consults, prescriptions, chat and rural appointments',
    approach: 'remote consultation platforms with appointment workflows',
    projects: [
      ['Video Consultation Booking Platform', 'React, Node.js, WebRTC'],
      ['Remote Prescription Delivery Portal', 'React, Node.js, MySQL'],
      ['Telemedicine Chat Consultation App', 'React, Socket.io, MySQL'],
      ['Rural Telehealth Appointment System', 'React, Node.js, MySQL'],
    ],
  },
  'Healthcare|Data Analytics': {
    context: 'OPD footfall, wait times, treatment costs and health camps',
    approach: 'healthcare operations analytics with dashboards',
    projects: [
      ['Hospital OPD Footfall Analytics', 'Python, Pandas, Power BI'],
      ['Patient Wait-Time Analytics Dashboard', 'Python, Pandas, Plotly'],
      ['Treatment Cost Analytics Dashboard', 'Python, Pandas, Power BI'],
      ['Health Camp Outcome Analytics', 'Python, Pandas, Flask'],
    ],
  },

  'Medical Image Processing|Image Segmentation': {
    context: 'MRI, skin lesions, CT nodules and retinal vessels',
    approach: 'pixel-level medical image segmentation with U-Net models',
    projects: [
      ['Brain Tumor Segmentation from MRI', 'Python, U-Net, OpenCV'],
      ['Skin Lesion Boundary Detection', 'Python, U-Net, TensorFlow'],
      ['Lung Nodule Segmentation from CT', 'Python, U-Net, SimpleITK'],
      ['Retinal Vessel Segmentation', 'Python, U-Net, OpenCV'],
    ],
  },
  'Medical Image Processing|Computer Vision': {
    context: 'X-rays, mammograms and histopathology slides',
    approach: 'medical image classification with vision models',
    projects: [
      ['X-Ray Bone Fracture Detection', 'Python, TensorFlow, OpenCV'],
      ['Chest X-Ray Abnormality Detection', 'Python, PyTorch, OpenCV'],
      ['Mammogram Mass Detection', 'Python, TensorFlow, OpenCV'],
      ['Histopathology Image Classification', 'Python, PyTorch, OpenCV'],
    ],
  },
  'Medical Image Processing|Deep Learning': {
    context: ' brain tumors, retina, chest X-rays and breast histology',
    approach: 'deep convolutional networks for diagnostic support',
    projects: [
      ['CNN-Based Brain Tumor Classification', 'Python, TensorFlow, Keras'],
      ['Diabetic Retinopathy Grade Prediction', 'Python, TensorFlow, OpenCV'],
      ['COVID-19 Chest X-Ray Detection', 'Python, PyTorch, OpenCV'],
      ['Breast Cancer Histology Classification', 'Python, TensorFlow, OpenCV'],
    ],
  },
  'Medical Image Processing|Disease Detection': {
    context: 'retina, MRI, handwriting, chest X-ray and skin images',
    approach: 'early disease screening from clinical images',
    projects: [
      ['AI Based Diabetic Retinopathy Detection', 'Python, CNN, TensorFlow'],
      ['Early Alzheimer Detection from MRI', 'Python, TensorFlow, SimpleITK'],
      ['Parkinson Disease Detection from Handwriting', 'Python, OpenCV, Scikit-learn'],
      ['Tuberculosis Detection from Chest X-Ray', 'Python, TensorFlow, OpenCV'],
      ['Skin Cancer Detection from Dermoscopy Images', 'Python, PyTorch, OpenCV'],
    ],
  },

  'AI in Healthcare|Machine Learning': {
    context: 'heart disease, diabetes, stroke and readmission records',
    approach: 'clinical risk prediction with interpretable ML',
    projects: [
      ['Heart Disease Risk Prediction', 'Python, Scikit-learn, Flask'],
      ['Diabetes Prediction using Clinical Data', 'Python, Scikit-learn, Flask'],
      ['Stroke Risk Prediction Model', 'Python, Scikit-learn, Pandas'],
      ['Hospital Readmission Risk Predictor', 'Python, Scikit-learn, MySQL'],
    ],
  },
  'AI in Healthcare|Deep Learning': {
    context: 'chest X-rays, skin lesions, retina and ECG signals',
    approach: 'deep learning models for clinical image and signal diagnosis',
    projects: [
      ['Deep Learning for Chest X-Ray Diagnosis', 'Python, TensorFlow, OpenCV'],
      ['CNN-Based Skin Cancer Detection', 'Python, PyTorch, OpenCV'],
      ['Retinal Disease Detection using CNN', 'Python, TensorFlow, OpenCV'],
      ['Deep Learning for ECG Arrhythmia Detection', 'Python, PyTorch, SciPy'],
    ],
  },
  'AI in Healthcare|Predictive Analytics': {
    context: 'deterioration, ICU stay, emergency demand and chronic disease',
    approach: 'healthcare forecasting with time-series analytics',
    projects: [
      ['Patient Deterioration Early Warning Dashboard', 'Python, Pandas, Flask'],
      ['ICU Length-of-Stay Prediction', 'Python, Scikit-learn, Plotly'],
      ['Emergency Room Demand Forecasting', 'Python, Statsmodels, Power BI'],
      ['Chronic Disease Progression Forecasting', 'Python, Pandas, Plotly'],
    ],
  },
  'AI in Healthcare|Clinical Decision Support': {
    context: 'treatment guidance, dosage, clinical guidelines and diagnosis',
    approach: 'evidence-based decision support with auditable recommendations',
    projects: [
      ['Evidence-Based Treatment Recommendation System', 'Python, Flask, MySQL'],
      ['Drug Dosage Decision Support Tool', 'Python, Flask, RDKit'],
      ['Clinical Guideline Assistant', 'Python, NLP, Flask'],
      ['Differential Diagnosis Support System', 'Python, Scikit-learn, Flask'],
    ],
  },

  'Health Monitoring|IoT': {
    context: 'vitals, blood pressure, fall detection and home safety',
    approach: 'remote health sensing with real-time alerts',
    projects: [
      ['Smart Health Monitoring Wearable', 'ESP32, Sensors, Thingspeak'],
      ['IoT-Based Patient Vital Monitor', 'ESP32, MAX30100, MQTT, React'],
      ['Remote Blood Pressure Monitoring System', 'ESP32, Pressure Sensor, Thingspeak'],
      ['Smart Home Fall Detection Sensor', 'ESP32, Accelerometer, MQTT'],
    ],
  },
  'Health Monitoring|Wearable Devices': {
    context: 'heart rate, activity, ECG patches and sleep quality',
    approach: 'wearable sensing with mobile dashboards',
    projects: [
      ['Wearable Heart Rate and SpO2 Tracker', 'ESP32, MAX30100, Flutter'],
      ['Smartwatch-Based Activity Monitor', 'ESP32, Accelerometer, Flutter'],
      ['Wearable ECG Patch Monitor', 'ESP32, AD8232, MQTT'],
      ['Wearable Sleep Quality Tracker', 'ESP32, Accelerometer, Flutter'],
    ],
  },
  'Health Monitoring|Remote Monitoring': {
    context: 'patients, elderly activity, recovery and rural health workers',
    approach: 'remote patient observation with secure telemonitoring',
    projects: [
      ['Remote Patient Monitoring Dashboard', 'ESP32, MQTT, React'],
      ['Elderly Activity Monitoring System', 'ESP32, PIR Sensor, MQTT'],
      ['Post-Surgery Recovery Monitoring App', 'Flutter, Node.js, MySQL'],
      ['Rural Health Worker Telemonitoring Portal', 'React, Node.js, MQTT'],
    ],
  },
  'Health Monitoring|Mobile Health': {
    context: 'medication reminders, records, fitness and appointments',
    approach: 'mobile health applications with patient-friendly interfaces',
    projects: [
      ['Medication Reminder Mobile App', 'Flutter, Firebase'],
      ['Personal Health Record Mobile App', 'Flutter, SQLite'],
      ['Diet and Fitness Tracking App', 'Flutter, Firebase'],
      ['Appointment and Prescription Mobile App', 'Flutter, Node.js, MySQL'],
    ],
  },

  'Medical Technology|Medical Devices': {
    context: 'ultrasound, thermometers, syringes and hearing aids',
    approach: 'medical device prototyping with measurement validation',
    projects: [
      ['Portable Ultrasound Probe Simulator', 'Raspberry Pi, Python, Display'],
      ['Digital Thermometer with Data Logging', 'Arduino, DS18B20, SD Card'],
      ['Smart Syringe Injection Monitor', 'Arduino, Flow Sensor, OLED'],
      ['Assistive Hearing Device Prototype', 'ESP32, Microphone, Amplifier'],
    ],
  },
  'Medical Technology|Lab Automation': {
    context: 'sample sorting, centrifuges, microscopes and reagent stock',
    approach: 'lab workflow automation with sensing and tracking',
    projects: [
      ['Automated Blood Sample Sorter', 'Arduino, Servo, RFID, Python'],
      ['Lab Centrifuge Monitoring System', 'ESP32, RPM Sensor, MQTT'],
      ['Digital Microscope Image Capture System', 'Raspberry Pi, Camera, Python'],
      ['Reagent Inventory Automation', 'React, Node.js, MySQL'],
    ],
  },
  'Medical Technology|Healthcare Analytics': {
    context: 'resource use, satisfaction, theatres and medical supplies',
    approach: 'healthcare operations analytics with decision dashboards',
    projects: [
      ['Hospital Resource Utilization Dashboard', 'Python, Pandas, Power BI'],
      ['Patient Satisfaction Analytics', 'Python, Pandas, Plotly'],
      ['Operation Theatre Efficiency Dashboard', 'Python, Pandas, Power BI'],
      ['Medical Supply Consumption Analytics', 'Python, Pandas, Flask'],
    ],
  },

  'Hospital Management|Hospital Management': {
    context: 'appointments, beds, pharmacy and ambulance dispatch',
    approach: 'integrated hospital workflows with role-based records',
    projects: [
      ['Hospital Appointment & Records System', 'React, Node.js, MySQL'],
      ['Inpatient Bed Management System', 'React, Node.js, MySQL'],
      ['Hospital Pharmacy Inventory Portal', 'React, Node.js, MySQL'],
      ['Ambulance Dispatch Management System', 'React, Node.js, MySQL'],
    ],
  },
  'Hospital Management|Appointment Systems': {
    context: 'doctor visits, OPD tokens, lab tests and vaccination',
    approach: 'appointment scheduling with queue and reminder workflows',
    projects: [
      ['Online Doctor Appointment Portal', 'React, Node.js, MySQL'],
      ['OPD Queue Token System', 'React, Node.js, MySQL'],
      ['Laboratory Test Booking Portal', 'React, Node.js, MySQL'],
      ['Vaccination Appointment Scheduler', 'React, Node.js, MySQL'],
    ],
  },
  'Hospital Management|Electronic Health Records': {
    context: 'patient history, prescriptions, reports and insurance linkage',
    approach: 'secure electronic record management with audit trails',
    projects: [
      ['Secure Electronic Health Record Portal', 'React, Node.js, MySQL'],
      ['Digital Prescription Management System', 'React, Node.js, MySQL'],
      ['Patient History and Report Archive', 'React, Node.js, MySQL'],
      ['Insurance and Billing Record Linkage', 'React, Node.js, MySQL'],
    ],
  },
  'Hospital Management|Billing Systems': {
    context: 'hospital bills, pharmacy sales, payments and OPD packages',
    approach: 'billing automation with GST, receipts and payment tracking',
    projects: [
      ['Hospital Billing and Insurance Portal', 'React, Node.js, MySQL'],
      ['Pharmacy Billing System', 'React, Node.js, MySQL'],
      ['Online Payment and Receipt Portal', 'React, Node.js, Razorpay'],
      ['OPD Package Billing Dashboard', 'React, Node.js, MySQL'],
    ],
  },
};

// Seed projects 17, 18 and 19 were created before their domain_id was populated.
// They are assigned to their genuine domains here without changing their IDs.
const NULL_DOMAIN_OVERRIDES = {
  17: { department: 'Commerce', domain: 'Sales Forecasting' },
  18: { department: 'Physics', domain: 'Data Analysis' },
  19: { department: 'Medical Image Processing', domain: 'Disease Detection' },
};

function catalogKey(departmentName, domainName) {
  return `${departmentName}|${domainName}`;
}

function getBlueprints(departmentName, domainName) {
  return CATALOG[catalogKey(departmentName, domainName)] || null;
}

function slugify(value) {
  return String(value).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function validateCatalog() {
  const titles = new Map();
  for (const [key, group] of Object.entries(CATALOG)) {
    if (!Array.isArray(group.projects) || group.projects.length < 4) {
      throw new Error(`Catalog group "${key}" must contain at least 4 projects.`);
    }
    if (!group.context || !group.approach) {
      throw new Error(`Catalog group "${key}" is missing context or approach.`);
    }
    for (const [title, technology] of group.projects) {
      if (!title || !technology) throw new Error(`Invalid blueprint in "${key}".`);
      if (titles.has(title.toLowerCase())) {
        throw new Error(`Duplicate project title in catalogue: "${title}" (${titles.get(title.toLowerCase())} and ${key}).`);
      }
      titles.set(title.toLowerCase(), key);
      if (title.length > 200) throw new Error(`Catalogue title too long: "${title}"`);
      if (slugify(title).length > 220) throw new Error(`Catalogue slug too long: "${title}"`);
    }
  }
  return titles.size;
}

module.exports = {
  CATALOG,
  NULL_DOMAIN_OVERRIDES,
  catalogKey,
  getBlueprints,
  slugify,
  validateCatalog,
};
