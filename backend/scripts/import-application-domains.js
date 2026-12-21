// Idempotent import for Application Project domains: Java, Android, PHP, MATLAB, Python, VLSI, NS2.
// - Preserves exact supplied titles
// - Normalizes project codes sequentially per domain (prefix + 01..)
// - Detects exact duplicate titles/codes in input and existing DB; reports them
// - Generates project-specific editable content (no fabricated IEEE/base-paper claims)
// - Safe rerun: skips already-imported exact titles in same domain
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const { formatProjectCode, ensureCounter } = require('../lib/project-code');

const dryRun = process.argv.includes('--dry-run');

const DOMAINS = [
  {
    slug: 'java', departmentSlug: 'java-projects', prefix: 'JA', codeDigits: 2, label: 'Java',
    titles: [
      'Online Shopping System', 'Civil Registry', 'Hospitel Management System', 'Library Management System', 'Online Quiz Exam', 'Real Estate Management System', 'Student Result System', 'Pharmacy Management System', 'Transport Company Management System', 'Bill Payment Management System', 'Blood Bank Management System', 'Doctors Appointment System', 'City Classifieds and Search', 'Food Ordering System', 'Online Music Library', 'Insurance Management with Tracking', 'Online Voting System', 'Online Banking System', 'Attendance Management System', 'Security System for DNS Using Cryptography', 'Travel and Tourism Management System', 'Crime Files Management System', 'Online Recruitment System', 'Courier Management System', 'Online Job Search System', 'Automatic Generation of Social Event Storyboard from Image Click-Through Data'
    ],
  },
  {
    slug: 'android', departmentSlug: 'android-projects', prefix: 'AN', codeDigits: 2, label: 'Android',
    titles: [
      'Farmer Web App', 'Mehanics Findout Sms Alert Sytem', 'Help System Enterprenur-Women Scale', 'Android Job Portel', 'Find Friend App', 'Online Tourism App', 'Special School Child Education Donation System', 'School Bus Tracking Android App', 'Real Time Product Monitoring & Tracking System using fingerprint authentication', 'Student location tracker system in android', 'Android application for college website system', 'Android based voting system', 'Android charity app', 'Android tollgate automation app system', 'Android based child care safety unit', 'Wastage food delivery sms alert apps system', 'An application of mobile computing for student complaint', 'School application entry app', 'Patient Tracker self Diagonstic alert system', 'Patient tracker Self Diagonstic Self Alert System', 'Exam hall Allocation System', 'Event management system', 'E-learning App', 'Android based alumni management', 'Placement Unit App', 'Online donor app', 'College Notificaiton Alert App system', 'Exam Hall Allocation using android-dotnet', 'Health Care Appointment Search App', 'online bus pass renewal system using android', 'onloading and uploading in my privacy', 'Privacy Preserving Public Auditing in cloud storage using android', 'rumor dataset filtering from twitter using android', 'food calories diet info app system', 'DIAGONSTIC PEDICTION AFTER COVID', 'garpages complints sms tracking app system',
      'Secure Reversible Image Data Hiding over Encrypted Domain via Key Modulation', 'Development the Software Applications for Mobile Medical Systems Based on OS Android', 'FoodForCare: An Android Application for Self-Care with Healthy Food', 'Android Voice Recognition Application with Multi Speaker Feature', 'An Android-Based Mechanism for Energy Efficient Localization Depending on Indoor / Outdoor Context', 'A Hybrid Malware Detecting Scheme for Mobile Android Applications', 'Revisiting the Description-to-Behavior Fidelity in Android Applications', 'Telemonitoring System for Patients with Chronic Kidney Disease Undergoing Peritoneal Dialysis', 'Computing with Nearby Mobile Devices: A Work Sharing Algorithm for Mobile Edge-Clouds', 'Understanding Smartphone Sensor and App Data for Enhancing the Security of Secret Questions', 'Performance Analysis of Android-Based Real-Time Message Dissemination in VANETs', 'Machine Learning Classifiers for Android Malware Analysis', 'Generic and Efficient Constructions of Attribute-Based Encryption with Verifiable Outsourced Decryption', 'Cloud Workflow Scheduling with Deadlines and Time Slot Availability', 'MMBcloud-tree: Authenticated Index for Verifiable Cloud Service Selection', 'Publicly Verifiable Inner Product Evaluation over Outsourced Data Streams under Multiple Keys', 'Providing User Security Guarantees in Public Infrastructure', 'An Efficient File Hierarchy Attribute-Based Encryption Scheme in Cloud Computing', 'An Efficient Privacy-Preserving Ranked Keyword Search Method', 'CDA Generation and Integration for Health Information Exchange Based on Cloud Computing System', 'Circuit Ciphertext-Policy Attribute-Based Hybrid Encryption with Verifiable Delegation in Cloud Computing', 'CloudArmor: Supporting Reputation-Based Trust Management for Cloud Services', 'Conditional Identity-Based Broadcast Proxy Re-Encryption and Its Application to Cloud Email', 'Conjunctive Keyword Search With Designated Tester and Timing Enabled Proxy Re-Encryption Function for E-Health Clouds', 'DiploCloud: Efficient and Scalable Management of RDF Data in the Cloud', 'Dual-Server Public-Key Encryption With Keyword Search for Secure Cloud Storage', 'Dynamic and Public Auditing with Fair Arbitration for Cloud Data', 'Enabling Cloud Storage Auditing With Verifiable Outsourcing of Key Updates', 'Fine-Grained Two-Factor Access Control for Web-Based Cloud Computing Services', 'Geometric Range Search on Encrypted Spatial Data'
    ],
  },
  {
    slug: 'php', departmentSlug: 'php-projects', prefix: 'PH', codeDigits: 2, label: 'PHP',
    titles: [
      'Ngo trust management', 'leprosey turst management', 'Patient and doctor chatbot', 'Lab enrollment system', 'Students complint managment', 'Employee performance system', 'Charity event sytem', 'online bus ticket reservation', 'Employee Attendance management system', 'online exam system using php', 'online food ordering system-php', 'online shopping system-php', 'online quiz system using php', 'online voting system', 'class time scheduling -php', 'sample student management system', 'Task managementsystem', 'vehicle booking management system', 'Visitor pass own creation system', 'Online Pharmacy medicine purchasing system', 'Blood Bank Management System', 'IBilling Software', 'Restaurant Management System', 'School Management System', 'Online Courier Management System', 'automatic question generation', 'health care records security management system', 'real estate management', 'library management system', 'cibil score using php', 'credit card fraud detection system', 'Compliant Management System', 'automobile management system', 'Blood Bank And Donar Management System', 'Myprivacy mydesicion in social networks', 'NoDue fees sms alert system'
    ],
  },
  {
    slug: 'matlab', departmentSlug: 'matlab-projects', prefix: 'ML', codeDigits: 2, label: 'MATLAB',
    titles: [
      'SpineParseNet: Spine Parsing for Volumetric MR Image by a Two-Stage Segmentation Framework With Semantic Image Representation', 'Semi-Reference Sonar Image Quality Assessment Based on Task and Visual Perception', 'Neural Image Compression for Gigapixel Histopathology Image Analysis', 'CNN-Based Ultrasound Image Reconstruction for Ultrafast Displacement Tracking', 'A Novel Fast Single Image Dehazing Algorithm Based on Artificial Multiexposure Image Fusion', 'Interpretable Detail-Fidelity Attention Network for Single Image Super-Resolution', 'Contrast Enhancement of Multiple Tissues in MR Brain Images With Reversibility', 'A Supervised Segmentation Network for Hyperspectral Image Classification', 'A New Image Encryption Algorithm for Grey and Color Medical Images', 'Quantitative Evaluation of an Automated Cone-Based Breast Ultrasound Scanner for MRIâ€“3D US Image Fusion', 'Compressive Spectral Imaging Via Virtual Side Information SAR Image De-Noising via Grouping-Based PCA and Guided Filter', 'Distributed Learning and Inference With Compressed Images', 'An Image Reconstruction Method of Capacitively Coupled Electrical Impedance Tomography (CCEIT) Based on DBSCAN and Image Fusion', 'Coarse-to-Fine Lung Nodule Segmentation in CT Images With Image Enhancement and Dual-Branch Network', 'Rings for Privacy: An Architecture for Large Scale Privacy-Preserving Data Mining', 'Cine Cardiac MRI Motion Artifact Reduction Using a Recurrent Neural Network', 'Hierarchical Image Segmentation Based on Nonsymmetry and Anti-Packing Pattern Representation Model', 'Time-Frequency Domain Deep Convolutional Neural Network for the Classification of Focal and Non-Focal EEG Signals', 'A Wide Multimodal Dense U-Net for Fast Magnetic Resonance Imaging', 'Hierarchical Image Segmentation Based on Nonsymmetry and Anti-Packing Pattern Representation Model', 'Boosting Single Image Super-Resolution Learnt From Implicit Multi-Image Prior', 'Optimizing an Image Coding Framework with Deep Learning-Based Pre- and Post-Processing', 'Distributed Learning and Inference With Compressed Images', 'Determination of Soil Moisture Content Using Image Processing â€“ A Survey', 'High-Resolution Remote Sensing Image Captioning Based on Structured Attention', 'A Framework for Hexagonal Image Processing Using Hexagonal Pixel-Perfect Approximations in Subpixel Resolution', 'Correcting Higher Order Aberrations Using Image Processing', 'DenseNet Model with RAdam Optimization Algorithm for Cancer Image Classification', 'Technical Analysis of Intelligent Image Processing of Tea', 'Adversarial Attack Against Deep Saliency Models Powered by Non-Redundant Priors', 'Unsupervised Domain Adaptation Network With Category-Centric Prototype Aligner for Biomedical Image Segmentation', 'Transfer Learning for Automatic Brain Tumor Classification Using MRI Images', 'Cubemap-Based Perception-Driven Blind Quality Assessment for 360-Degree Images', 'IIR Based Digital Filter Design and Performance Analysis', 'Deformable Object Tracking with Gated Fusion', 'Human Behavioural Emotion Prediction', 'Hawkeye Vehicle Detection System', 'Energy Efficient Placement of a Drone Base Station for Minimum Required Transmit Power', 'DeepBreath: Deep Learning of Breathing Patterns for Automatic Stress Recognition Using Low-Cost Thermal Imaging in Unconstrained Settings', 'Improving the Visual Quality of Size-Invariant Visual Cryptography for Grayscale Images', 'Medical Image Enhancement Using Gamma Correction Based on DWT-SVD Technique', 'A Machine Learning Approach to Detect Wormhole Attacks in Internet of Things', 'Detecting the Scene by the Structure of Motion Technique Using Autonomous Drone Navigation', 'Monitoring and Analysis of Power Quality in Electric Vehicle Charging Stations', 'Active Power Decoupling and Controlling for Single-Phase FACTS Device', 'Factorization-Based Active Contour for Water-Land SAR Image Segmentation via the Fusion of Features', 'Quantum Image Steganography Protocol Based on Quantum Image Expansion and Grover Search Algorithm'
    ],
  },
  {
    slug: 'python', departmentSlug: 'python-projects', prefix: 'PY', codeDigits: 2, label: 'Python',
    titles: [
      'Fault Protection in Microgrid Using Wavelet Multiresolution Analysis and Data Mining', 'Design of Multi-Functional Access Control System', 'Will EU\'s GDPR Act as an Effective Enforcer to Gain Consent?', 'Periods and Classifications of RR Lyrae Stars in the Globular Cluster M15', 'Client Puzzle Protocols as Countermeasure Against Automated Threats to Web Applications', 'Employing Blockchain Technology to Strengthen Security of Wireless Sensor Networks', 'Construct Food Safety Traceability System for People\'s Health Under the Internet of Things and Big Data', 'Construct Food Safety Traceability System for People\'s Health Under the Internet of Things and Big Data', 'Highly Contrast Image Correction for Dim Boundary Separation of Image Semantic Segmentation', 'Safe and Reusable Approach for Pin-to-Port Assignment in Multiboard FPGA Data Acquisition and Control Designs', 'A Facial Expression Recognition Method Based on a Multibranch Cross-Connection Convolutional Neural Network', 'SEO Analysis Using Python Web Scraping', 'SEO Analysis Using Python Web Scraping', 'Deep Neural Networks for Predicting Solar Radiation at Hail Region, Saudi Arabia', 'Automatic Exam Correction Framework (AECF) for the MCQs, Essays, and Equations Matching', 'Automatic Exam Correction Framework (AECF) for the MCQs, Essays, and Equations Matching', 'A PyMOL Snippet Library for Jupyter to Boost Researcher Productivity', 'Clustering Introductory Computer Science Exercises Using Topic Modeling Methods', 'An Intelligent Data Mining-Based Fault Detection and Classification Strategy for Microgrid', 'A Facial Expression Recognition Method Based on a Multibranch Cross-Connection Convolutional Neural Network', 'A Facial Expression Recognition Method Based on a Multibranch Cross-Connection Convolutional Neural Network', 'A Facial Expression Recognition Method Based on a Multibranch Cross-Connection Convolutional Neural Network', 'A Facial Expression Recognition Method Based on a Multibranch Cross-Connection Convolutional Neural Network', 'Distributed Support Vector Machines Over Dynamic Balanced Directed Networks', 'Koopman Operator Based Modeling for Quadrotor Control on SE(3)', 'Horus: Interference-Aware and Prediction-Based Scheduling in Deep Learning Systems', 'Machine Learning for the Control of Prosthetic Arms: Using Electromyographic Signals for Improved Performance', 'A Machine Learning Approach for GRB Detection in AstroSat CZTI Data', 'A Generic Data Analytics System for Manufacturing Productions', 'Linear Aggregation Using Python', 'Leaf Disease Detection', 'A Fast Content-Based Spam Filtering Algorithm With Fuzzy-SVM and K-Means', 'Exploring Colorectal Cancer Genes Through Data Mining Techniques', 'Data Mining Technique With Cluster Analysis Using K-Means Algorithm for LQ45 Index on Indonesia Stock Exchange', 'Using Data Mining Approaches to Build Credit Scoring Model', 'A Financial Statement Fraud Detection Model Based on Hybrid Data Mining Methods', 'Ship Traffic Flow Prediction Based on AIS Data Mining', 'Algorithm Optimization of Anomaly Detection Based on Data Mining', 'A Framework for Sentiment Analysis With Opinion Mining of Hotel Reviews', 'Big Data Platform for Air Quality Analysis and Prediction', 'A Data Mining-Based Model for Detection of Fraudulent Behaviour in Water Consumption', 'Extracting Disaster Characteristics Using Text Mining', 'Classification Algorithm for Edible Mushroom Identification', 'Data Analytics Approach for Train Timetable Performance Measures Using Automatic Train Supervision Data'
    ],
  },
  {
    slug: 'vlsi', departmentSlug: 'vlsi-projects', prefix: 'VL', codeDigits: 2, label: 'VLSI',
    titles: [
      'Capacitive Modeling of Cylindrical Surrounding Double-Gate MOSFETs for Hybrid RF Applications', 'Dielectric-Modulated Bulk-Planar Junctionless Field-Effect Transistor for Biosensing Applications', 'Fast and Accurate Estimation of Statistical Eye Diagram for Nonlinear High-Speed Links', 'Cost-Effective Test Screening Method on 40-nm Embedded SRAMs for Low-Power MCUs', 'Reusable Delay Path Synthesis for Lightening Asynchronous Pipeline Controller', 'Functional Constraints in the Selection of Two-Cycle Gate-Exhaustive Faults for Test Generation', 'An Efficient Parallel Processor for Dense Tensor Computation', 'A 13-bit 312.5-MS/s Pipelined SAR ADC With Open-Loop Integrator-Based Residue Amplifier and Gain-Stabilized Integration Time Generation', 'PhaseCamouflage: Leveraging Adiabatic Operation to Thwart Reverse Engineering', 'Cryptographic Accelerators for Digital Signature Based on Ed25519', 'A Three-Stage Comparator and Its Modified Version With Fast Speed and Low Kickback', 'A 120â€“150 GHz Power Amplifier in 28-nm CMOS Achieving 21.9-dB Gain and 11.8-dBm Psat for Sub-THz Imaging System', 'A Bidirectional Nonlinearly Coupled QVCO With Passive Phase Interpolation for Multiphase Signals Generation', 'ASSURE: RTL Locking Against an Untrusted Foundry', 'Architectural Exploration for Energy-Efficient Fixed-Point Kalman Filter VLSI Design', 'Droplet Transportation in MEDA-Based Biochips: An Enhanced Technique for Intelligent Cross-Contamination Avoidance', 'Parallel and Flexible 5G LDPC Decoder Architecture Targeting FPGA', 'High-Performance Logic-on-Memory Monolithic 3-D IC Designs for Arm Cortex-A Processors', 'DOVA PRO: A Dynamic Overwriting Voltage Adjustment Technique for STT-MRAM L1 Cache Considering Dielectric Breakdown Effect', 'An Ultralow-Power OOK/BFSK/DBPSK Wake-Up Receiver Based on Injection-Locked Oscillator', 'Development of a Photoelectric Adjustment System With Extended Range for Fluorescence Immunochromatographic Assay Strip Readers', 'AI-Powered Terahertz VLSI Testing Technology for Ensuring Hardware Security and Reliability', 'A Generalized Power Supply Induced Jitter Model Based on Power Supply Rejection Ratio Response', 'Enabling Write-Reduction Multiversion Scheme With Efficient Dual-Range Query Over NVRAM', 'Converter-Free Power Delivery Using Voltage Stacking for Near/Subthreshold Operation', 'An Efficient VLSI Architecture for FastICA by Using the Algebraic Jacobi Method for EVD', 'A 3-Phase Resonant Switched-Capacitor Converter for Data Center 48-V Rack Power Distribution', 'On the Design of a Fault-Tolerant Scalable Three Dimensional NoC-Based Digital Neuromorphic System With On-Chip Learning', 'Splitter Trees in Single Flux Quantum Circuits', 'Analytical Modeling of Jitter in Bang-Bang CDR Circuits Featuring Phase Interpolation', 'ARXON: A Framework for Approximate Communication Over Photonic Networks-on-Chip', 'A 32-Gb/s PAM-4 SST Transmitter With Four-Tap FFE Using High-Impedance Driver in 28-nm FDSOI', 'Design of FPGA-Implemented Reed-Solomon Erasure Code (RS-EC) Decoders With Fault Detection and Location on User Memory', 'An Efficient 3D ReRAM Convolution Processor Design for Binarized Weight Networks', 'A 64.1mW Accurate Real-Time Visual Object Tracking Processor With Spatial Early Stopping on Siamese Network', 'A 43.1TOPS/W Energy-Efficient Absolute-Difference-Accumulation Operation Computing-In-Memory With Computation Reuse', 'Low Power 4Ã—4 Bit Multiplier Design Using Dadda Algorithm and Optimized Full Adder', 'DLAU: A Scalable Deep Learning Accelerator Unit on FPGA', 'Design of Low-Power High-Performance 2Ã—4 and 4Ã—16 Mixed-Logic Line Decoders', 'Design and Implementation of 32-Bits MIPS Processor to Perform QRD Based on FPGA', 'True Single-Phase Adiabatic Circuitry', 'A Modified Partial Product Generator for Redundant Binary Multipliers', 'A Deep Reinforcement Learning Network for Traffic Light Cycle Control', 'Design and Analysis of Carry Look Ahead Adder Using CMOS Technique', 'Design and Analysis of Carry Look Ahead Adder Using CMOS Technique', 'Low-Power, High-Sensitivity Readout Integrated Circuit With Clock-Gating', 'Supply Voltage Dependency on the Single Event', 'High Speed Low Power Flash ADC Design for Ultra Wide Band Applications', 'A Novel 8T Cell-Based Subthreshold Static RAM for Ultra-Low Power Platform Applications', 'Ultra-Low Power Platform Applications', 'Material Analysis of High Degree of Variability in Thin CMOS for SRAM Current Sense Amplifier', 'Column-Selection-Enabled 10T SRAM Utilizing Shared Diff-VDD Write and Dropped-VDD Read for Power Reduction', 'Low Power BIST Based Multiplier Design and Simulation Using FPGA', 'Optimizing the Implementation of SEC-DAEC Codes in FPGAs', 'A Low Latency and Resource Efficient Enable RSA Cryptoprocessor Architecture', 'Design and Analysis of Digital Counters for VLSI Applications', 'VLSI Implementation of Turbo Coder for LTE Using Verilog HDL'
    ],
  },
  {
    slug: 'ns2', departmentSlug: 'ns2-projects', prefix: 'NS', codeDigits: 2, label: 'NS2',
    titles: [
      'Intrusion Detection System Using Voting-Based Neural Network', 'An Evaluation Method of Internal Network Security Defense Ability Based on Device Traffic', 'Communication Security Design of Distribution Automation System with Multiple Protection', 'DeepKeyGen: A Deep Learning-Based Stream Cipher Generator for Medical Image Encryption and Decryption', 'Implementation of Low Delay Distribution Terminal Security Protection', 'Security Issues in Narrowband-IoT: Towards Green Communication', 'Research on the Design of the Implementation Plan of Network Security Level Protection of Information Security', 'Cubemap-Based Perception-Driven Blind Quality Assessment for 360-Degree Images', 'Time-Series Snapshot Network for Partner Recommendation: A Case Study on OSS', 'A Content-Based Image Retrieval Scheme Using Compressible Encrypted Images', 'A New Image Encryption Algorithm for Grey and Color Medical Images', 'Quantitative Evaluation of an Automated Cone-Based Breast Ultrasound Scanner for MRIâ€“3D US Image Fusion', 'Compressive Spectral Imaging Via Virtual Side Information', 'SAR Image De-Noising via Grouping-Based PCA and Guided Filter', 'Distributed Learning and Inference With Compressed Images', 'An Image Reconstruction Method of Capacitively Coupled Electrical Impedance Tomography (CCEIT) Based on DBSCAN and Image Fusion', 'Coarse-to-Fine Lung Nodule Segmentation in CT Images With Image Enhancement and Dual-Branch Network', 'Rings for Privacy: An Architecture for Large Scale Privacy-Preserving Data Mining', 'Cine Cardiac MRI Motion Artifact Reduction Using a Recurrent Neural Network', 'Hierarchical Image Segmentation Based on Nonsymmetry and Anti-Packing Pattern Representation Model', 'A Wide Multimodal Dense U-Net for Fast Magnetic Resonance Imaging', 'Hierarchical Image Segmentation Based on Nonsymmetry and Anti-Packing Pattern Representation Model', 'Boosting Single Image Super-Resolution Learnt From Implicit Multi-Image Prior', 'Optimizing an Image Coding Framework with Deep Learning-Based Pre- and Post-Processing', 'Distributed Learning and Inference With Compressed Images', 'Determination of Soil Moisture Content Using NS2 â€“ A Survey', 'High-Resolution Remote Sensing Image Captioning Based on Structured Attention', 'A Framework for Hexagonal NS2 Using Hexagonal Pixel-Perfect Approximations in Subpixel Resolution', 'Correcting Higher Order Aberrations Using NS2', 'DenseNet Model With RAdam Optimization Algorithm for Cancer Image Classification', 'Technical Analysis of Intelligent NS2 of Tea', 'Adversarial Attack Against Deep Saliency Models Powered by Non-Redundant Priors', 'Unsupervised Domain Adaptation Network With Category-Centric Prototype Aligner for Biomedical Image Segmentation', 'Transfer Learning for Automatic Brain Tumor Classification Using MRI Images', 'Cubemap-Based Perception-Driven Blind Quality Assessment for 360-Degree Images', 'Komondor: A Wireless Network Simulator for Next-Generation High-Density WLANs', 'Poster Abstract: Evaluation of a LoRa Mesh Wireless Networking System Supporting Time-Critical Transmission and Data Lost Recovery', 'Power Allocation with a Wireless Multi-cast Aware Routing for Virtual Network Embedding', 'Cluster Head Selection Based on Neural Networks in Wireless Sensor Networks', 'A Method for Planning Wireless Terminal Access Network Based on Fuzzy Analytic Hierarchy Process', 'The Concept of 2-Layer Routing for Wireless 5G Networks and Beyond', 'An Anonymous Routing Scheme for Preserving Location Privacy in Wireless Sensor Networks', 'Weighted Proportional Allocation Based Power Allocation in Wireless Network Virtualization for Future Wireless Networks', 'On the Negatively Correlated Eavesdropper in Indoor Wireless Body Area Networks', 'Performance Analysis of Wireless Sensor Networks Under Adverse Scenario of Attack', 'Enhanced Distance-Based Gossip Protocols for Wireless Sensor Networks', 'Load- and Interference-Balance Hybrid Routing Protocol for Hybrid Wireless Mesh Network', 'End-to-End Delay Analysis of a Wireless Sensor Network Using Stochastic Network Calculus', 'Real Time Monitoring of High Temperature of Remote Places Using Wireless Sensor Network Without Use of Any Peripheral Hardware', 'Leaf-Compatible Autonomous RFID-Based Wireless Temperature Sensors for Precision Agriculture', '2.4/5.8GHz Dual-Band Rectifiers for Aerospace Wireless Sensor and RF Energy Harvester System', 'Weighted DV-Hop Localization Algorithm for Wireless Sensor Network Based on Differential Evolution Algorithm', 'An Energy-Efficient Metric for Relay Selection in Large-Scale Multi-Hop Wireless Networks', 'Comparison of TCP Congestion Control Algorithms in Network Coded Relaying Scheme', 'A Wireless Sensor Network Localization Algorithm Based on Particle Swarm Optimization Aided Least Square Support Vector Machine', 'An Energy Consumption Control Scheme Based on Radial Basis Function in Wireless Sensor Networks', 'Data Separation Considering Smoothness of Sensing Data in Physical Wireless Parameter Conversion Sensor Networks', 'A New Load Balancing Routing Scheme for Wireless Body Area Networks', 'A New Approach of Energy Efficient Load Balancing for Wireless Sensor Networks', 'Maximizing Secrecy Rate and Payoff Through Wireless Virtualization in Heterogeneous Wireless Networks', 'Context-Aware Caching with Social Behavior in MEC-Enabled Wireless Cellular Networks', 'In-Network Performance Measurements for Software Defined Wireless Sensor Networks', 'Statistical Study of Energy and Time Costs of Fault Tolerance in Multilevel and EDCR Protocols', 'S-PRAC: Fast Partial Packet Recovery with Network Coding in Very Noisy Wireless Channels', 'Multi-Channel Utilization for Local Data Sharing in Multi-Layered Wireless Robotic Networks', 'A System Design of Tight Physical Integration for Large-Scale Vehicular Network Emulation', 'Modern Agriculture Using Wireless Sensor Network', 'Advanced Design of Wireless Communication Network for Building Monitoring', 'Development of a Human Body Phantom Model for Wireless Body Area Network Applications', 'Wireless Neural Network: Enabling Neural Computing over Wireless Sensor Network Based on Superposition Transmissions', 'Asymmetric Hidden Node Problem Aware Routing Metric for Wireless Mesh Networks', 'An Efficient Localization Algorithm for Mobile Wireless Sensor Networks', 'Analysis of the Evaluation Index for Jamming Partition Battlefield Wireless Networks', 'Hybrid Optical Wireless Network Based on Visible Light Communications (VLC)-WiFi Heterogeneous Interconnection', 'Directive and Reconfigurable Antenna for Wireless Sensor Network to Improve Link Quality Between Nodes', 'Simulated Kalman Filter Optimization Algorithm for Maximization of Wireless Sensor Networks Coverage', 'Energy-Aware Clustering Algorithms Used in Wireless Sensor Networks', 'Application of Wi-Fi and LoRa Technologies for Wireless Measurement of Physical Quantities', 'Energy Efficient Ad Hoc Networking Devices for Off-the-Grid Public Safety Networks', 'An Analysis of a Large Scale Wireless Image Distribution System Deployment', 'Hybrid WSN Node Deployment Optimization Strategy Based on CS Algorithm', 'A PSO Based Malicious Node Detection and Energy Efficient Clustering in Wireless Sensor Network', 'Data Transfer Methods for Information-Centric Networking-Based Wireless Sensor Network Platform', 'CFTM: A Centralized Fault Tolerant Mechanism for Wireless Sensor Networks', 'Research on Wireless Interference Co-Location Method Based on Virtual Nodes', 'Design of Wireless Sensor Network Location Algorithm Based on TDOA', 'Dynamic Connectivity Establishment and Cooperative Scheduling for QoS-Aware Wireless Body Area Networks', 'On Modeling Shortest Path Length Distribution in Scale-Free Network Topologies', 'Real-Time Intersection-Based Segment Aware Routing Algorithm for Urban Vehicular Networks', 'Traffic-Aware Efficient Mapping of Wireless Body Area Networks to Health Cloud Service Providers in Critical Emergency Situations', 'A Realistic Distributed Conditional Privacy Preserving Authentication Scheme for Vehicular Ad Hoc Networks', 'Dense-Device-Enabled Cooperative Networks for Efficient and Secure Transmission', 'MobiT: Distributed and Congestion Resilient Trajectory Based Routing for Vehicular Delay Tolerant Networks', 'An Efficient Message-Authentication Scheme Based on Edge Computing for Vehicular Ad Hoc Networks', 'CISRP: Connectivity-Aware Intersection-Based Shortest Path Routing Protocol for VANETs in Urban Environments', 'ROSE: Robustness Strategy for Scale-Free Wireless Sensor Networks'
    ],
  },
];

function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function normTitle(s) { return clean(s).toLowerCase(); }
function slugify(v) { return String(v || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
function hasAny(t, words) { const l = t.toLowerCase(); return words.some(w => l.includes(w)); }

function domainTech(slug) {
  return ({
    java: ['Java', 'JSP/Servlets', 'MySQL', 'HTML/CSS/JavaScript', 'Apache Tomcat'],
    android: ['Android (Java/Kotlin)', 'XML UI', 'Firebase/SQLite', 'REST API', 'Android Studio'],
    php: ['PHP', 'MySQL', 'HTML/CSS', 'JavaScript', 'Apache/XAMPP'],
    matlab: ['MATLAB', 'Image Processing Toolbox', 'Signal Processing Toolbox', 'Simulink/Deep Learning Toolbox', 'GUI/Script Modules'],
    python: ['Python', 'Flask/Django', 'NumPy/Pandas', 'Scikit-learn/OpenCV', 'MySQL/SQLite'],
    vlsi: ['Verilog/VHDL', 'Xilinx Vivado/ModelSim', 'FPGA/CMOS Design Flow', 'MATLAB/Simulation Tools', 'Synthesis & Timing Analysis'],
    ns2: ['NS2/Network Simulation', 'Tcl/C++', 'OTcl Scripts', 'NAM/XGraph', 'Wireless Sensor Network Modules'],
  })[slug] || ['Programming Tools', 'Database', 'Web/UI Technologies'];
}

function priceFor(title, slug) {
  let price = 3000;
  const t = title.toLowerCase();
  if (hasAny(t, ['deep learning', 'neural', 'machine learning', 'cryptography', 'blockchain', 'secure', 'encryption', 'fpga', 'vlsi', 'sar adc', '5g', 'ldpc'])) price += 1500;
  if (hasAny(t, ['detection', 'prediction', 'analysis', 'optimization', 'segmentation', 'recognition', 'classification'])) price += 900;
  if (hasAny(t, ['management', 'tracking', 'monitoring', 'booking', 'reservation', 'system'])) price += 500;
  if (hasAny(t, ['android', 'cloud', 'iot', 'network', 'wireless'])) price += 300;
  if (slug === 'matlab' || slug === 'vlsi' || slug === 'ns2') price += 500;
  return Math.min(6999, Math.max(3000, Math.round(price / 100) * 100));
}

function buildContent(title, code, domainLabel, domainSlug) {
  const subject = clean(title);
  const t = subject.toLowerCase();
  const tech = domainTech(domainSlug);
  const isSecurity = hasAny(t, ['security', 'secure', 'encryption', 'cryptography', 'privacy', 'authentication', 'intrusion', 'attack', 'fraud']);
  const isML = hasAny(t, ['learning', 'neural', 'classification', 'prediction', 'detection', 'recognition', 'segmentation', 'mining']);
  const isNet = hasAny(t, ['network', 'routing', 'wireless', 'sensor', 'ns2', 'manet', 'vanet', 'iot']);
  const isMgmt = hasAny(t, ['management', 'booking', 'reservation', 'system', 'tracking', 'monitoring', 'billing']);
  const overview = `${subject} is a ${domainLabel}-based project designed to address the practical workflow described in the title. It provides a structured implementation with clear modules, validated processing, and user-oriented outputs suitable for final year project development and demonstration.`;
  const intro = `${subject} focuses on implementing a reliable ${domainLabel} solution for the problem domain indicated by the project title. The project organizes the required data, processing steps, and output flow into a maintainable application/model so users can understand, operate, and evaluate the system effectively.`;
  const problem = `Manual or traditional approaches related to ${subject.toLowerCase()} can be inefficient, error-prone, and difficult to monitor. There is a need for a structured ${domainLabel} implementation that improves accuracy, traceability, and usability while handling project-specific requirements.`;
  const existing = `In the existing approach, the process is often handled through disconnected tools, manual effort, or limited automation. This makes data handling, monitoring, and result generation slower and less reliable.`;
  const disadv = ['Manual or semi-automated handling increases effort and errors.', 'Tracking, reporting, and maintenance are difficult.', 'Scalability and consistency are limited.', 'Security/validation can be weak in conventional workflows.', 'Project-specific insights are harder to obtain quickly.'].join('\n');
  const proposed = `The proposed ${subject} system implements a ${domainLabel}-based solution with organized modules, validated inputs, and clear processing flow. ${isSecurity ? 'It emphasizes secure handling, controlled access, and reliable verification.' : isML ? 'It uses data/model-driven processing to improve prediction, classification, or analysis quality.' : isNet ? 'It improves communication, routing, monitoring, or network performance through structured simulation/logic.' : 'It improves operational efficiency through centralized processing and reporting.'}`;
  const objectives = [`To design and implement ${subject} using ${domainLabel} technologies.`, 'To improve accuracy, efficiency, and usability of the target workflow.', 'To provide structured modules for processing, management, and reporting.', 'To validate the system with project-specific scenarios and outputs.', 'To deliver a maintainable academic project with clear documentation.'].join('\n');
  const methodology = `The project follows requirement analysis, design, implementation, testing, and documentation. ${domainLabel} components are used to build the core workflow, data handling, and output generation. Each module is validated against the project objective and refined for reliable demonstration.`;
  const architecture = isNet ? 'Network/simulation architecture with node configuration, protocol/traffic logic, processing modules, and result analysis outputs.' : isML ? 'Data/input layer, preprocessing, model/algorithm processing, evaluation, and result visualization/output layer.' : 'Input/UI layer, application/business logic layer, database/storage or processing layer, and reporting/output layer.';
  const modules = ['User/Admin Interface', 'Input & Data Management', isSecurity ? 'Security & Verification' : isML ? 'Processing & Analysis' : isNet ? 'Network/Simulation Configuration' : 'Core Workflow Processing', 'Report/Result Module', 'System Management'];
  const moduleDesc = modules.map((m, i) => `${i + 1}. ${m}: ${m === 'User/Admin Interface' ? 'Provides controlled access and interaction for users/administrators.' : m === 'Input & Data Management' ? 'Handles project data capture, validation, storage, and retrieval.' : m === 'Security & Verification' ? 'Applies authentication, secure checks, and protected processing.' : m === 'Processing & Analysis' ? 'Executes the main algorithm/logic and generates project-specific outputs.' : m === 'Network/Simulation Configuration' ? 'Configures nodes, communication parameters, and scenario execution.' : m === 'Core Workflow Processing' ? `Implements the main ${subject.toLowerCase()} workflow.` : m === 'Report/Result Module' ? 'Displays results, logs, summaries, or reports for evaluation.' : 'Supports configuration, maintenance, and administrative control.'}`).join('\n');
  const sw = domainSlug === 'matlab' ? ['Windows 10/11', 'MATLAB R2021a or later', 'Required MATLAB Toolboxes', 'Microsoft Office for documentation'] : domainSlug === 'vlsi' ? ['Windows 10/11 / Linux', 'Xilinx Vivado/ModelSim/ISE as required', 'HDL Simulator', 'Documentation tools'] : domainSlug === 'ns2' ? ['Ubuntu/Linux or Windows with NS2 environment', 'NS2/NAM', 'Tcl/C++ compiler tools', 'XGraph/trace analysis tools'] : ['Windows 10/11', 'Appropriate IDE/Runtime', 'Database/Browser as required', 'Documentation tools'];
  const hw = domainSlug === 'vlsi' ? ['Intel i5 Processor or equivalent', '8 GB RAM minimum', '20 GB free disk space', 'FPGA development board (if hardware implementation required)'] : ['Intel i3/i5 Processor or equivalent', '8 GB RAM minimum', '20 GB free disk space', 'Standard display/peripherals'];
  const adv = ['Improves efficiency and reduces manual effort.', 'Provides structured and project-specific processing.', 'Supports clear outputs, reports, or analysis.', 'Can be extended with additional features.', 'Useful for academic demonstration and practical learning.'].join('\n');
  const dis = ['Requires proper environment setup and configuration.', 'Performance depends on dataset/input quality or scenario design.', 'Advanced extensions may need additional integration effort.'].join('\n');
  const apps = [`Academic implementation for ${domainLabel} domain.`, `Practical prototype for ${subject.toLowerCase()}.`, 'Learning and demonstration of project-specific technologies.', 'Base for future research or product enhancement.'].join('\n');
  const future = ['Add advanced analytics or automation features.', 'Improve UI/visualization and reporting.', 'Integrate cloud/mobile/real-time extensions where applicable.', 'Enhance security, scalability, and performance.'].join('\n');
  return { overview, intro, problem, existing, disadv, proposed, objectives, methodology, architecture, modules: modules.join('\n'), moduleDesc, technology: tech.slice(0, 4).join(', '), techDetail: tech.join(', '), sw: sw.join('\n'), hw: hw.join('\n'), adv, dis, apps, future };
}

async function main() {
  let conn;
  const report = [];
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ieee_projects_madurai_new',
      ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
    });

    const [[cat]] = await conn.query("SELECT id,slug FROM categories WHERE slug='application-projects'");
    if (!cat) throw new Error('Category not found: application-projects');

    // TiDB requires an explicit projects.id
    const [[idRow]] = await conn.query(
      'SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM projects'
    );
    let nextProjectId = Number(idRow.next_id);

    // Validate all department and domain mappings before inserting anything.
    const resolved = [];
    for (const cfg of DOMAINS) {
      const [[dept]] = await conn.query(
        'SELECT id,slug,name FROM departments WHERE slug=? AND category_id=?',
        [cfg.departmentSlug, cat.id]
      );
      if (!dept) {
        throw new Error(`Department not found for domain "${cfg.slug}": expected slug "${cfg.departmentSlug}" under category "application-projects" (id=${cat.id})`);
      }
      const [[domain]] = await conn.query(
        'SELECT id,slug,name FROM domains WHERE slug=? AND department_id=?',
        [cfg.slug, dept.id]
      );
      if (!domain) {
        throw new Error(`Domain not found: "${cfg.slug}" in department "${dept.slug}" (id=${dept.id})`);
      }
      resolved.push({ cfg, dept, domain });
    }

    for (const { cfg, dept, domain } of resolved) {
      const r = { domain: cfg.slug, department: dept.slug, dbDepartmentId: dept.id, dbDomainId: domain.id, dbDomainSlug: domain.slug, prefix: cfg.prefix, dryRun, received: cfg.titles.length, imported: 0, existing: 0, duplicateTitlesInInput: [], duplicateCodesInInput: [], normalizedCodes: [], failed: [] };
      const seen = new Map(); // normTitle -> firstIndex
      cfg.titles.forEach((t, i) => { const k = normTitle(t); if (seen.has(k)) r.duplicateTitlesInInput.push({ title: clean(t), firstIndex: seen.get(k) + 1, duplicateIndex: i + 1 }); else seen.set(k, i); });

      // existing titles in domain
      const [existingRows] = await conn.query('SELECT id,project_code,title FROM projects WHERE category_id=? AND department_id=? AND domain_id=?', [cat.id, dept.id, domain.id]);
      const existingByTitle = new Map(existingRows.map(x => [normTitle(x.title), x]));

      // determine max existing numeric for prefix across all projects to avoid duplicate codes
      const [codeRows] = await conn.query('SELECT project_code FROM projects WHERE project_code REGEXP ?', [`^${cfg.prefix}_[0-9]+$`]);
      let maxN = 0;
      for (const row of codeRows) { const m = String(row.project_code).match(new RegExp(`^${cfg.prefix}_(\\d+)$`)); if (m) maxN = Math.max(maxN, Number(m[1])); }
      const assignedCodes = new Set([
        ...existingRows.map(x => String(x.project_code)),
        ...codeRows.map(x => String(x.project_code)),
      ]);

      const processDomain = async (nextValueStart) => {
        let nextValue = nextValueStart;
        for (let i = 0; i < cfg.titles.length; i++) {
          const title = clean(cfg.titles[i]);
          const key = normTitle(title);
          if (seen.get(key) !== i) { continue; } // exact duplicate title in supplied input - reported, skip
          const existing = existingByTitle.get(key);
          // normalize code sequentially by order in domain import
          let seq = i + 1;
          let code = formatProjectCode(cfg.prefix, seq);
          // if code already used by another project not this title, bump seq forward
          while (assignedCodes.has(code) && (!existing || String(existing.project_code) !== code)) { seq++; code = formatProjectCode(cfg.prefix, seq); }
          if (code !== formatProjectCode(cfg.prefix, i + 1)) r.normalizedCodes.push({ title, supplied: formatProjectCode(cfg.prefix, i + 1), assigned: code, reason: 'code collision' });

          if (existing) {
            // if existing has different code, keep existing code stable
            r.existing++;
            assignedCodes.add(String(existing.project_code));
            continue;
          }

          if (dryRun) {
            r.imported++;
            assignedCodes.add(code);
            existingByTitle.set(key, { id: null, project_code: code, title });
            const n = Number(String(code).split('_')[1]);
            if (Number.isFinite(n) && nextValue <= n) nextValue = n + 1;
            continue;
          }

          const ctn = buildContent(title, code, cfg.label, cfg.slug);
          const now = new Date();
          const slug = `${slugify(title)}-${slugify(code)}`.slice(0, 180);
          const price = priceFor(title, cfg.slug);
          try {
            const [res] = await conn.query(
              `INSERT INTO projects (
                id,project_code,title,slug,category_id,department_id,domain_id,
                short_description,description,technology,image_url,price,duration,project_level,
                featured,status,created_at,updated_at,
                abstract,problem_statement,existing_system,proposed_system,system_architecture,
                objectives,features,modules,technologies_detail,software_requirements,hardware_requirements,
                advantages,applications,future_scope,demo_video_url,
                difficulty_level,project_type,implementation_methodology,ieee_reference,reference_year,
                reference_link,reference_status,reference_doi,
                introduction,disadvantages,module_description,discount_percent,
                base_paper_url,base_paper_file,video_url,video_file,
                base_paper_title,base_paper_authors,base_paper_journal,base_paper_year,base_paper_doi,
                base_paper_summary,base_paper_contribution,conclusion,
                base_paper_publisher,base_paper_publication,base_paper_keywords,base_paper_publication_type,
                base_paper_citation,base_paper_pdf_url,base_paper_verified,base_paper_source,base_paper_abstract
              ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
              [nextProjectId++, code, title, slug, cat.id, dept.id, domain.id,
                ctn.overview, ctn.overview, ctn.technology, null, price, '3 - 6 months', 'Final Year',
                0, 1, now, now,
                ctn.overview, ctn.problem, ctn.existing, ctn.proposed, ctn.architecture,
                ctn.objectives, ctn.adv, ctn.modules, ctn.techDetail, ctn.sw, ctn.hw,
                ctn.adv, ctn.apps, ctn.future, null,
                'Intermediate', 'Application Project', ctn.methodology, null, null,
                null, 'unverified', null,
                ctn.intro, ctn.disadv, ctn.moduleDesc, 0,
                null, null, null, null,
                null, null, null, null, null,
                null, null, null,
                null, null, null, null,
                null, null, 0, null, null]
            );
            r.imported++;
            assignedCodes.add(code);
            existingByTitle.set(key, { id: res.insertId, project_code: code, title });
            const n = Number(String(code).split('_')[1]);
            if (Number.isFinite(n) && nextValue <= n) nextValue = n + 1;
          } catch (e) {
            r.failed.push({ title, code, error: e.message, codeNumber: e.code });
            console.error('INSERT ERROR:', code, e.message);
          }
        }
        return nextValue;
      };

      if (dryRun) {
        const [[counter]] = await conn.query('SELECT next_value FROM project_code_counters WHERE prefix=?', [cfg.prefix]);
        await processDomain(Math.max(counter?.next_value || 1, maxN + 1));
      } else {
        await ensureCounter(conn, cfg.prefix, Math.max(1, maxN + 1));
        await conn.beginTransaction();
        try {
          await conn.query('INSERT IGNORE INTO project_code_counters (prefix,next_value) VALUES (?,?)', [cfg.prefix, Math.max(1, maxN + 1)]);
          const [[counter]] = await conn.query('SELECT next_value FROM project_code_counters WHERE prefix=? FOR UPDATE', [cfg.prefix]);
          const nextValue = await processDomain(Math.max(counter?.next_value || 1, maxN + 1));
          await conn.query('UPDATE project_code_counters SET next_value=? WHERE prefix=?', [nextValue, cfg.prefix]);
          await conn.commit();
        } catch (e) {
          await conn.rollback();
          throw e;
        }
      }
      report.push(r);
      console.log(`${dryRun ? '[DRY-RUN] ' : ''}DOMAIN ${cfg.slug} (dept=${dept.slug}#${dept.id}, domain=${domain.slug}#${domain.id}): received=${r.received} imported=${r.imported} existing=${r.existing} dupTitles=${r.duplicateTitlesInInput.length} failed=${r.failed.length}`);
    }
    if (dryRun) console.log('DRY RUN ONLY: No projects were inserted and project_code_counters were not modified.');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    if (conn) await conn.end();
  }
}

main().catch(e => { console.error(e); process.exit(1); });



